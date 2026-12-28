import axios from 'axios';
import { clearSavedVerdicts, getDeviceId, getDeviceKey, resetDevice, setSignedIn, wasSignedIn } from './device';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

api.interceptors.request.use((config) => {
    config.headers.set('x-device-id', getDeviceId());
    config.headers.set('x-device-key', getDeviceKey());
    config.headers.set('x-timezone', Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata');
    return config;
});

// The server refuses profiles whose old ID was exposed. Start a fresh one and say so:
// the user must know that their allergies are no longer saved.
const noticeAccount = (response) => {
    const signedIn = response.config.url === '/api/user/me' ? response.data?.data?.signedIn : undefined;
    if (signedIn === false && wasSignedIn()) {
        // Deleted from another phone. The allergies are gone, so the user has to know.
        clearSavedVerdicts();
        alert('Your account was deleted. Allergies and family members are no longer saved on this phone.');
    }
    if (signedIn !== undefined) setSignedIn(signedIn);
    return response;
};

api.interceptors.response.use(noticeAccount, (error) => {
    const { config, response } = error;
    if (response?.data?.code !== 'DEVICE_REJECTED' || config.retriedWithNewDevice) throw error;

    // Parallel requests can all be refused; only the first one resets the device.
    if (config.headers.get('x-device-id') === getDeviceId()) {
        resetDevice();
        alert('For your security we created a new profile. Please add your allergies and family again, or sign in.');
    }
    return api({ ...config, retriedWithNewDevice: true });
});

export default api;
