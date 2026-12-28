import axios from 'axios';
import { getDeviceId, getDeviceKey, resetDevice } from './device';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

api.interceptors.request.use((config) => {
    config.headers.set('x-device-id', getDeviceId());
    config.headers.set('x-device-key', getDeviceKey());
    config.headers.set('x-timezone', Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata');
    return config;
});

// The server refuses profiles whose old ID was exposed. Start a fresh one and say so:
// the user must know that their allergies are no longer saved.
api.interceptors.response.use(undefined, (error) => {
    const { config, response } = error;
    if (response?.data?.code !== 'DEVICE_REJECTED' || config.retriedWithNewDevice) throw error;

    // Parallel requests can all be refused; only the first one resets the device.
    if (config.headers.get('x-device-id') === getDeviceId()) {
        resetDevice();
        alert('For your security we created a new profile. Please add your allergies and health details again.');
    }
    return api({ ...config, retriedWithNewDevice: true });
});

export default api;
