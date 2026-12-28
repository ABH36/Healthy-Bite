import api from './api';
import { lang } from './lang';
import { getPushToken } from '../firebase';

const SYNCED = 'hb_fcm_synced';
const OFF = 'hb_push_off';

export const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator;
export const notificationsOn = () => canNotify() && Notification.permission === 'granted' && localStorage.getItem(OFF) !== 'true';
export const notificationsBlocked = () => canNotify() && Notification.permission === 'denied';

const sync = async () => {
    const token = await getPushToken();
    if (!token) return false;
    // Google changes the address now and then, so it is compared and not only sent once
    if (localStorage.getItem(SYNCED) !== `${token}:${lang}`) {
        await api.post('/api/user/fcm', { token, language: lang });
        localStorage.setItem(SYNCED, `${token}:${lang}`);
    }
    return true;
};

// On opening the app. Never asks for permission.
export const refreshNotifications = () => {
    if (notificationsOn()) sync().catch(e => console.warn('Notifications not refreshed:', e.message));
};

// Only from a tap on a button that says what the messages are for
export const enableNotifications = async () => {
    if (!canNotify() || (await Notification.requestPermission()) !== 'granted') return false;
    localStorage.removeItem(OFF);
    return sync();
};

export const disableNotifications = async () => {
    await api.delete('/api/user/fcm');
    localStorage.removeItem(SYNCED);
    localStorage.setItem(OFF, 'true');
};
