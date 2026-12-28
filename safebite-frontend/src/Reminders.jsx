import React, { useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { t } from './utils/lang';
import { canNotify, disableNotifications, enableNotifications, notificationsBlocked, notificationsOn } from './utils/notifications';

const Reminders = () => {
    const [on, setOn] = useState(notificationsOn);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    if (!canNotify()) return null;

    const change = async () => {
        setBusy(true);
        setError('');
        try {
            if (on) { await disableNotifications(); setOn(false); }
            else if (await enableNotifications()) setOn(true);
            else setError(notificationsBlocked()
                ? t('Notifications are blocked. Allow them for this site in your browser settings.', 'नोटिफ़िकेशन बंद हैं। ब्राउज़र की सेटिंग में इस साइट के लिए चालू करें।')
                : t('Notifications could not be switched on.', 'नोटिफ़िकेशन चालू नहीं हो पाए।'));
        } catch { setError(t('That did not work. Please try again.', 'यह नहीं हो पाया। फिर कोशिश करें।')); }
        finally { setBusy(false); }
    };

    return (
        <section className="bg-[#121212] border border-white/10 rounded-2xl p-4">
            <button onClick={change} disabled={busy} className="w-full flex items-center gap-3 text-left disabled:opacity-50">
                {on ? <Bell size={20} className="text-[#1DBF73] shrink-0" /> : <BellOff size={20} className="text-gray-400 shrink-0" />}
                <span className="flex-1">
                    <span className="block text-sm font-bold text-white">{on ? t('Reminders are on', 'रिमाइंडर चालू हैं') : t('Remind me before things expire', 'खराब होने से पहले याद दिलाएं')}</span>
                    <span className="block text-xs text-gray-400">{on ? t('Tap to switch them off', 'बंद करने के लिए दबाएं') : t('At most one reminder a day', 'दिन में ज़्यादा से ज़्यादा एक रिमाइंडर')}</span>
                </span>
            </button>
            {error && <p role="alert" className="text-sm text-red-300 mt-2">{error}</p>}
        </section>
    );
};

export default Reminders;
