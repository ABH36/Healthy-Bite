const Device = require('../models/Device');
const User = require('../models/userModel');
const Review = require('../models/Review');
const Report = require('../models/Report');
const Label = require('../models/Label');
const StockItem = require('../models/StockItem');
const { toPublicPerson, MAX_FAMILY } = require('./people');

class FamilyFull extends Error {}

const needsOf = (person) => {
    const { ageGroup, dietType, allergens, watch } = toPublicPerson('', '', person.healthProfile);
    return JSON.stringify([ageGroup === 'adult' ? undefined : ageGroup, dietType, [...allergens].sort(), [...watch].sort()]);
};
const NO_NEEDS = needsOf({});

// Reports from before accounts existed only carry the ID of the phone
const ownedBy = (user) => ({ $or: [{ user: user._id }, { user: null, deviceId: user.deviceId }] });

// Someone used this phone without an account and then signed in to an existing one.
// Nothing is dropped: people whose needs the account does not know yet are added to it.
const mergeInto = async (account, guest, device) => {
    const known = new Set([account, ...account.family].map(needsOf));
    const incoming = [guest, ...guest.family].filter(p => needsOf(p) !== NO_NEEDS && !known.has(needsOf(p)));
    if (account.family.length + incoming.length > MAX_FAMILY) throw new FamilyFull();
    for (const { name, healthProfile, guardianConfirmedAt } of incoming) {
        account.family.push({ name: name === 'User' ? 'From this phone' : name, healthProfile, guardianConfirmedAt });
    }

    for (const day of guest.dailyLog) {
        const same = account.dailyLog.find(d => d.date === day.date);
        if (same) same.products.push(...day.products);
        else account.dailyLog.push(day);
    }
    if (!account.consent?.version && guest.consent?.version) account.consent = guest.consent;
    await account.save();

    const reviewed = await Review.distinct('barcode', { user: account._id });
    await Review.deleteMany({ user: guest._id, barcode: { $in: reviewed } });
    await Promise.all([Review, Report].map(M => M.updateMany(ownedBy(guest), { user: account._id })));
    const labelled = await Label.distinct('barcode', { user: account._id });
    await Label.deleteMany({ user: guest._id, barcode: { $in: labelled } });
    await Label.updateMany({ user: guest._id }, { user: account._id });
    await StockItem.updateMany({ user: guest._id }, { user: account._id });
    await Device.updateOne({ _id: device._id }, { user: account._id });
    await User.deleteOne({ _id: guest._id });
};

const exportAccount = async (user) => {
    const [devices, reviews, reports, labels, stock] = await Promise.all([
        Device.find({ user: user._id }).select('createdAt fcmToken').lean(),
        Review.find(ownedBy(user)).select('-_id barcode userName healthRating tasteRating comment date').lean(),
        Report.find(ownedBy(user)).select('-_id barcode productName issueType description status createdAt').lean(),
        Label.find({ user: user._id }).select('-_id barcode name brand ingredientsText nutrition isDrink createdAt').lean(),
        StockItem.find({ user: user._id }).select('-_id name barcode expiresOn createdAt').lean()
    ]);
    return {
        app: 'HealthyBite',
        exportedAt: new Date(),
        signedInWithGoogle: Boolean(user.firebaseUid),
        googleAccountId: user.firebaseUid,
        createdAt: user.createdAt,
        consent: user.consent?.version ? { version: user.consent.version, at: user.consent.at } : null,
        people: [toPublicPerson('me', user.name, user.healthProfile), ...user.family.map(p => ({
            ...toPublicPerson(String(p._id), p.name, p.healthProfile), guardianConfirmedAt: p.guardianConfirmedAt
        }))],
        streak: { current: user.currentStreak, best: user.bestStreak },
        foodLog: user.dailyLog.map(d => ({ date: d.date, products: d.products.map(({ barcode, name, verdict, time }) => ({ barcode, name, verdict, time })) })),
        reviews,
        reports,
        productsYouAdded: labels,
        atHome: stock,
        devices: devices.map(d => ({ addedAt: d.createdAt, notifications: Boolean(d.fcmToken) }))
    };
};

// The profile goes last, so a failure halfway can simply be repeated
const deleteAccount = async (user, auth) => {
    if (user.firebaseUid) {
        await auth.deleteUser(user.firebaseUid).catch(err => { if (err.code !== 'auth/user-not-found') throw err; });
    }
    await Promise.all([Review.deleteMany(ownedBy(user)), Report.deleteMany(ownedBy(user)), Label.deleteMany({ user: user._id }), StockItem.deleteMany({ user: user._id })]);
    await User.deleteOne({ _id: user._id });
    await Device.deleteMany({ user: user._id });
};

module.exports = { mergeInto, exportAccount, deleteAccount, FamilyFull };
