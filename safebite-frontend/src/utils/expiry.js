import { lang, t } from './lang';
import { today } from './days';

export const daysLeft = (expiresOn) => Math.round((Date.parse(expiresOn) - Date.parse(today())) / 86400000);

export const showDay = (day) => new Date(`${day}T12:00:00`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// How it reads and looks. "Expired" is only what the date on the pack says.
export const describeExpiry = (expiresOn) => {
    if (!expiresOn) return { text: t('No date', 'तारीख नहीं'), style: 'text-gray-400', soon: false };
    const left = daysLeft(expiresOn);
    if (left < 0) return { text: t('Date has passed', 'तारीख निकल गई'), style: 'text-red-400', soon: true };
    if (left === 0) return { text: t('Today is the last day', 'आज आखिरी दिन है'), style: 'text-red-400', soon: true };
    if (left === 1) return { text: t('1 day left', '1 दिन बचा'), style: 'text-yellow-400', soon: true };
    return { text: t(`${left} days left`, `${left} दिन बचे`), style: left <= 3 ? 'text-yellow-400' : 'text-gray-300', soon: left <= 3 };
};
