import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app;
// null when Firebase is not configured
export const getFirebaseApp = () => {
  const { apiKey, projectId, appId } = firebaseConfig;
  if (!apiKey || !projectId || !appId) return null;
  app ??= initializeApp(firebaseConfig);
  return app;
};

let messagingPromise;

// Push is optional: resolves to null when it is not configured or the browser lacks support.
const loadMessaging = () => {
  messagingPromise ??= (async () => {
    if (!getFirebaseApp() || !firebaseConfig.messagingSenderId) return null;
    if (!(await isSupported())) return null;
    return getMessaging(getFirebaseApp());
  })().catch((error) => {
    console.warn('Push notifications unavailable:', error.message);
    return null;
  });
  return messagingPromise;
};

export const requestPermission = async () => {
  const messaging = await loadMessaging();
  if (!messaging) return null;
  if ((await Notification.requestPermission()) !== 'granted') return null;
  return getToken(messaging, { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY });
};

// Returns a function that stops listening.
export const listenForMessages = (handler) => {
  let active = true;
  let unsubscribe = () => {};
  loadMessaging().then((messaging) => {
    if (messaging && active) unsubscribe = onMessage(messaging, handler);
  });
  return () => { active = false; unsubscribe(); };
};
