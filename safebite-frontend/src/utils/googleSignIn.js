import { initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirebaseApp } from '../firebase';
import api from './api';

let auth;
const loadAuth = () => {
    const app = getFirebaseApp();
    // Nothing is kept in the browser: the server links this phone's own key to the account
    if (app) auth ??= initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
    return auth;
};

export const canSignIn = () => Boolean(loadAuth());

// Must be called directly from a tap, or the browser blocks the window
export const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const { user } = await signInWithPopup(loadAuth(), provider);
    try {
        await api.post('/api/user/sign-in', { token: await user.getIdToken(), consent: true });
    } finally {
        await signOut(auth);
    }
};
