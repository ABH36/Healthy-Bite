const ID = 'safeBite_deviceId';
const KEY = 'safeBite_deviceKey';

const randomHex = (bytes) =>
    Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, '0')).join('');

export const getDeviceId = () => {
    let id = localStorage.getItem(ID);
    if (!id) {
        id = 'device_' + crypto.randomUUID();
        localStorage.setItem(ID, id);
    }
    return id;
};

// Secret that proves this phone owns its profile. It is only ever sent to our own API.
export const getDeviceKey = () => {
    let key = localStorage.getItem(KEY);
    if (!key) {
        key = randomHex(32);
        localStorage.setItem(KEY, key);
    }
    return key;
};

// Saved verdicts depend on the health profile, so they must go when the profile changes.
export const clearSavedVerdicts = () => {
    localStorage.removeItem('safebite_history');
    localStorage.removeItem('safebite_compare_item');
};

// Remembers that this phone had an account, so its disappearance can be noticed
const SIGNED_IN = 'hb_signed_in';
export const wasSignedIn = () => localStorage.getItem(SIGNED_IN) === 'true';
export const setSignedIn = (value) => (value ? localStorage.setItem(SIGNED_IN, 'true') : localStorage.removeItem(SIGNED_IN));

export const resetDevice = () => {
    setSignedIn(false);
    localStorage.removeItem(ID);
    localStorage.removeItem(KEY);
    localStorage.removeItem('hb_fcm_synced');
    clearSavedVerdicts();
};

// After signing out or deleting: keep only the language
export const eraseThisPhone = () => {
    const keep = ['safeBite_lang', 'safebite_lang', 'hb_rules_version'];
    Object.keys(localStorage).filter(k => /^(safebite_|hb_)/i.test(k) && !keep.includes(k)).forEach(k => localStorage.removeItem(k));
};
