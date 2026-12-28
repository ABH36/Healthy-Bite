import React, { useState } from 'react';
import { Download, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import api from './utils/api';
import { canSignIn, signInWithGoogle } from './utils/googleSignIn';
import { clearSavedVerdicts, eraseThisPhone, setSignedIn } from './utils/device';

const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];

const Account = ({ signedIn, lang, onChange }) => {
    const t = (en, hi) => (lang === 'hi' ? hi : en);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [deleting, setDeleting] = useState(false);

    const run = async (action, errorText) => {
        setBusy(true);
        setMessage('');
        try { await action(); }
        catch (e) {
            console.warn('Account action failed:', e.code || e.message);
            if (!CANCELLED.includes(e.code)) setMessage(errorText(e));
        } finally { setBusy(false); }
    };
    const tryAgain = () => t('That did not work. Check your internet and try again.', 'यह नहीं हो पाया। इंटरनेट देखें और फिर कोशिश करें।');

    const signIn = () => run(async () => {
        await signInWithGoogle();
        setSignedIn(true);
        clearSavedVerdicts();
        await onChange();
        setMessage(t('Your family is saved to your Google account.', 'आपका परिवार आपके Google खाते में सेव है।'));
    }, (e) => {
        if (e.code === 'auth/popup-blocked') return t('Your browser blocked the Google window. Allow pop-ups and try again.', 'ब्राउज़र ने Google की विंडो रोक दी। पॉप-अप की अनुमति दें और फिर कोशिश करें।');
        if (e.response?.data?.code === 'FAMILY_FULL') return t('Your account and this phone together have too many people. Remove someone first.', 'आपके खाते और इस फ़ोन में मिलाकर बहुत ज़्यादा लोग हैं। पहले किसी को हटाएं।');
        return tryAgain();
    });

    const leave = () => { eraseThisPhone(); window.location.assign('/'); };

    const signOut = () => {
        if (!confirm(t('Sign out on this phone? Your family stays saved in your account.', 'इस फ़ोन से साइन आउट करें? आपका परिवार आपके खाते में सेव रहेगा।'))) return;
        run(async () => { await api.post('/api/user/sign-out'); leave(); }, tryAgain);
    };

    const download = () => run(async () => {
        const { data } = await api.get('/api/user/export');
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        const link = Object.assign(document.createElement('a'), { href: url, download: 'healthybite-my-data.json' });
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, tryAgain);

    const remove = () => run(async () => {
        await api.delete('/api/user', { data: { confirm: 'DELETE' } });
        alert(t('Everything is deleted.', 'सब कुछ हटा दिया गया है।'));
        leave();
    }, tryAgain);

    const row = 'w-full flex items-center gap-3 py-3 text-left text-sm font-bold';

    return (
        <section className="bg-[#121212] p-4 rounded-2xl border border-white/10">
            {signedIn ? (
                <p className="flex gap-3 text-sm text-gray-200 pb-3"><ShieldCheck size={20} className="text-[#1DBF73] shrink-0" />{t('Saved to your Google account. Sign in on another phone to see the same family.', 'आपके Google खाते में सेव है। दूसरे फ़ोन पर साइन इन करने से यही परिवार दिखेगा।')}</p>
            ) : (
                <div className="pb-3">
                    <h2 className="text-lg font-black text-white">{t('Do not lose your family list', 'परिवार की सूची सुरक्षित रखें')}</h2>
                    <p className="text-sm text-gray-300 mt-1 mb-3">{t('It is only linked to this phone now. Sign in to keep it when you change phones.', 'अभी यह सिर्फ़ इस फ़ोन से जुड़ी है। फ़ोन बदलने पर भी रखने के लिए साइन इन करें।')}</p>
                    {canSignIn() ? (
                        <>
                            <button onClick={signIn} disabled={busy} className="w-full bg-white text-black py-3.5 rounded-xl font-bold disabled:opacity-50">{t('Continue with Google', 'Google से जारी रखें')}</button>
                            <p className="text-xs text-gray-400 mt-2">
                                {t('By continuing you confirm that you are 18 or older and agree to our', 'जारी रखकर आप पुष्टि करते हैं कि आप 18 साल या ज़्यादा के हैं और सहमत हैं:')}{' '}
                                <a href="/privacy-policy" target="_blank" rel="noreferrer" className="underline">{t('privacy policy', 'प्राइवेसी पॉलिसी')}</a>, <a href="/terms" target="_blank" rel="noreferrer" className="underline">{t('terms', 'शर्तें')}</a>.
                            </p>
                        </>
                    ) : <p className="text-sm text-gray-400">{t('Sign-in is not available right now.', 'साइन इन अभी उपलब्ध नहीं है।')}</p>}
                </div>
            )}

            {message && <p role="status" className="text-sm text-white bg-white/10 rounded-xl p-3 mb-2">{message}</p>}

            <div className="border-t border-white/10 pt-1">
                <button onClick={download} disabled={busy} className={`${row} text-gray-200`}><Download size={18} />{t('Download my data', 'मेरा डेटा डाउनलोड करें')}</button>
                {signedIn && <button onClick={signOut} disabled={busy} className={`${row} text-gray-200`}><LogOut size={18} />{t('Sign out', 'साइन आउट')}</button>}
                <button onClick={() => setDeleting(true)} disabled={busy} className={`${row} text-red-300`}><Trash2 size={18} />{t('Delete my data', 'मेरा डेटा हटाएं')}</button>
            </div>

            {deleting && (
                <div role="alertdialog" aria-label={t('Delete my data', 'मेरा डेटा हटाएं')} className="mt-2 p-4 rounded-xl bg-red-950/60 border border-red-500/40">
                    <p className="text-sm text-white">{t('This deletes your family list, food log, reviews, reports and sign-in, on every phone. It cannot be undone.', 'इससे आपके परिवार की सूची, खाने का रिकॉर्ड, रिव्यू, रिपोर्ट और साइन इन हर फ़ोन से हट जाएंगे। यह वापस नहीं आ सकता।')}</p>
                    <div className="flex gap-2 mt-3">
                        <button onClick={() => setDeleting(false)} className="flex-1 py-3 rounded-xl bg-white/10 text-white font-bold text-sm">{t('Keep it', 'रहने दें')}</button>
                        <button onClick={remove} disabled={busy} className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold text-sm disabled:opacity-50">{t('Delete everything', 'सब हटाएं')}</button>
                    </div>
                </div>
            )}
        </section>
    );
};

export default Account;
