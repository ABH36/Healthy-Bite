const firebase = require('../config/firebaseAdmin');
const Device = require('../models/Device');
const User = require('../models/userModel');
const { mergeInto, exportAccount, deleteAccount, FamilyFull } = require('../services/accountService');
const { recordConsent } = require('../services/people');

const fail = (res, action, err) => {
    console.error(`${action} failed:`, err.message);
    res.status(500).json({ message: 'Server Error' });
};

// The Google token is checked once. After that the phone's own key opens the account.
const signIn = async (req, res) => {
    const auth = firebase.getAuth();
    if (!auth) return res.status(503).json({ message: 'Sign-in is not available right now.' });

    const { token } = req.body || {};
    let google;
    try {
        if (typeof token !== 'string' || !token) throw new Error('missing token');
        google = await auth.verifyIdToken(token);
        if (google.firebase?.sign_in_provider !== 'google.com') throw new Error('not a Google sign-in');
    } catch (err) {
        console.warn('Sign-in refused:', err.code || err.message);
        return res.status(401).json({ message: 'Google sign-in failed. Please try again.' });
    }

    const { user, device } = req;
    if (user.firebaseUid && user.firebaseUid !== google.uid) {
        return res.status(409).json({ code: 'OTHER_ACCOUNT', message: 'Sign out of the other account first.' });
    }

    try {
        let account = await User.findOne({ firebaseUid: google.uid });
        if (!account) {
            user.firebaseUid = google.uid;
            account = user;
        }
        if (!recordConsent(account, req.body)) return res.status(400).json({ code: 'CONSENT_REQUIRED', message: 'Please accept the privacy policy.' });

        if (account._id.equals(user._id)) await account.save();
        else await mergeInto(account, user, device);
        res.json({ success: true });
    } catch (err) {
        if (err instanceof FamilyFull) return res.status(409).json({ code: 'FAMILY_FULL', message: 'The family list is full. Remove someone first.' });
        fail(res, 'Sign-in', err);
    }
};

// Only this phone. A profile without an account would be lost, so it has to be deleted on purpose instead.
const signOut = async (req, res) => {
    if (!req.user.firebaseUid) return res.status(400).json({ message: 'You are not signed in.' });
    try {
        await Device.deleteOne({ _id: req.device._id });
        res.json({ success: true });
    } catch (err) { fail(res, 'Sign-out', err); }
};

const download = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store').json(await exportAccount(req.user));
    } catch (err) { fail(res, 'Export', err); }
};

const remove = async (req, res) => {
    if (req.body?.confirm !== 'DELETE') return res.status(400).json({ message: 'Please confirm.' });
    const auth = firebase.getAuth();
    if (req.user.firebaseUid && !auth) return res.status(503).json({ message: 'Deleting is not available right now. Please try again later.' });
    try {
        await deleteAccount(req.user, auth);
        res.json({ success: true });
    } catch (err) { fail(res, 'Account deletion', err); }
};

module.exports = { signIn, signOut, download, remove };
