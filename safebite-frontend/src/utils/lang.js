const KEY = 'safeBite_lang';

export const getLanguage = () => localStorage.getItem(KEY) || (navigator.language?.startsWith('hi') ? 'hi' : 'en');

// Changing the language reloads the app, so one value per visit is enough
export const lang = getLanguage() === 'hi' ? 'hi' : 'en';
export const t = (en, hi) => (lang === 'hi' ? hi : en);

export const toggleLanguage = () => {
    localStorage.setItem(KEY, lang === 'hi' ? 'en' : 'hi');
    window.location.reload();
};
