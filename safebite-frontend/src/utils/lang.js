const KEY = 'safeBite_lang';

const chosen = localStorage.getItem(KEY) || navigator.language || '';

// Changing the language reloads the app, so one value per visit is enough
export const lang = chosen.startsWith('hi') ? 'hi' : 'en';
export const t = (en, hi) => (lang === 'hi' ? hi : en);

export const toggleLanguage = () => {
    localStorage.setItem(KEY, lang === 'hi' ? 'en' : 'hi');
    window.location.reload();
};
