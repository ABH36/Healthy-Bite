import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode, Html5QrcodeSupportedFormats as Formats } from 'html5-qrcode';
import { ArrowLeft, ImageUp, Search } from 'lucide-react';
import api from './utils/api';
import { t } from './utils/lang';
import { saveToHistory } from './utils/history';

const BARCODE = /^[0-9]{8,14}$/;
const OPTIONS = {
    // Only the codes printed on food packs. A QR code on the same pack is ignored.
    formatsToSupport: [Formats.EAN_13, Formats.EAN_8, Formats.UPC_A, Formats.UPC_E],
    useBarCodeDetectorIfSupported: true,
    verbose: false
};
const frame = (width, height) => ({ width: Math.floor(width * 0.85), height: Math.floor(Math.min(height * 0.6, width * 0.5)) });

const Scanner = () => {
    const navigate = useNavigate();
    const [camera, setCamera] = useState('starting'); // starting, on, off
    const [attempt, setAttempt] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [code, setCode] = useState('');
    const busy = useRef(false);

    // Returns true when the page was left
    const lookUp = useCallback(async (barcode) => {
        setLoading(true);
        setError('');
        try {
            const { data } = await api.get(`/api/products/barcode/${barcode}`, { timeout: 20000 });
            saveToHistory(barcode, data.data);
            navigate('/result', { state: { product: data.data, alternatives: data.alternatives, barcode } });
            return true;
        } catch (err) {
            const status = err.response?.status;
            if (status === 404) {
                navigate('/result', { state: { barcode } });
                return true;
            }
            setLoading(false);
            setError(!status ? t('No connection. Check your internet and try again.', 'इंटरनेट नहीं मिला। देखें और फिर कोशिश करें।')
                : status === 429 ? t('Too many scans. Please wait a minute.', 'बहुत ज़्यादा स्कैन हो गए। एक मिनट रुकें।')
                    : t('That did not work. Please try again.', 'यह नहीं हो पाया। फिर कोशिश करें।'));
            return false;
        }
    }, [navigate]);

    useEffect(() => {
        const reader = new Html5Qrcode('reader', OPTIONS);
        let left = false;
        const onCode = async (text) => {
            if (busy.current || !BARCODE.test(text)) return;
            busy.current = true;
            navigator.vibrate?.(60);
            await lookUp(text);
            // After an error the same code is read again only when the user has seen the message
            setTimeout(() => { busy.current = false; }, 2500);
        };
        const started = reader.start({ facingMode: 'environment' }, { fps: 10, qrbox: frame }, onCode, () => {})
            .then(() => { if (!left) setCamera('on'); }, () => { if (!left) setCamera('off'); });
        return () => {
            left = true;
            // The camera must have started before it can be stopped
            started.then(() => (reader.isScanning ? reader.stop() : undefined)).catch(() => {});
        };
    }, [lookUp, attempt]);

    const submit = (e) => {
        e.preventDefault();
        const digits = code.replace(/\s/g, '');
        if (BARCODE.test(digits)) lookUp(digits);
        else setError(t('A barcode has 8 to 14 digits.', 'बारकोड में 8 से 14 अंक होते हैं।'));
    };

    const readFile = async (e) => {
        const [file] = e.target.files;
        e.target.value = '';
        if (!file) return;
        setError('');
        const reader = new Html5Qrcode('file-reader', OPTIONS);
        try {
            const text = await reader.scanFile(file, false);
            if (!BARCODE.test(text)) throw new Error('not a food barcode');
            await lookUp(text);
        } catch { setError(t('No barcode found in this photo.', 'इस फ़ोटो में बारकोड नहीं मिला।')); }
    };

    return (
        <div className="min-h-full p-4 max-w-md mx-auto space-y-4">
            <div className="flex items-center gap-2">
                <button onClick={() => navigate('/')} aria-label={t('Back', 'वापस')} className="p-3 -ml-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-xl font-black text-white">{t('Scan a pack', 'पैकेट स्कैन करें')}</h1>
            </div>

            <div className="relative rounded-3xl overflow-hidden bg-[#121212] border border-white/10 min-h-[280px]">
                <div id="reader" className="w-full" />
                {camera !== 'on' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4">
                        <p className="text-sm text-gray-200">{camera === 'starting' ? t('Opening the camera...', 'कैमरा खुल रहा है...') : t('The camera could not be opened. Allow the camera for this site, or type the number.', 'कैमरा नहीं खुला। इस साइट को कैमरे की अनुमति दें, या नंबर टाइप करें।')}</p>
                        {camera === 'off' && <button onClick={() => { setCamera('starting'); setAttempt(attempt + 1); }} className="px-5 py-3 rounded-xl bg-white/10 text-white font-bold text-sm">{t('Try again', 'फिर कोशिश करें')}</button>}
                    </div>
                )}
                {loading && <div role="status" className="absolute inset-0 bg-black/80 flex items-center justify-center text-white font-bold">{t('Checking...', 'जांच रहे हैं...')}</div>}
            </div>
            <p className="text-sm text-gray-300 text-center">{t('Hold the barcode inside the box, in good light.', 'बारकोड को डिब्बे के अंदर रखें, अच्छी रोशनी में।')}</p>
            {error && <p role="alert" className="text-sm text-red-200 bg-red-950 border border-red-500/40 rounded-2xl p-3">{error}</p>}

            <form onSubmit={submit} className="flex gap-2">
                <input type="text" inputMode="numeric" value={code} onChange={e => setCode(e.target.value)} aria-label={t('Barcode number', 'बारकोड नंबर')} placeholder={t('Or type the barcode number', 'या बारकोड नंबर टाइप करें')}
                    className="flex-1 min-w-0 bg-[#121212] border border-white/20 rounded-xl p-3 text-white text-base" />
                <button type="submit" disabled={loading || !code} aria-label={t('Check', 'जांचें')} className="px-5 rounded-xl bg-[#1DBF73] text-black disabled:opacity-40"><Search size={20} /></button>
            </form>
            <label className="flex items-center justify-center gap-2 py-3 rounded-xl border border-white/20 text-white text-sm font-bold cursor-pointer">
                <ImageUp size={18} />{t('Use a photo of the barcode', 'बारकोड की फ़ोटो चुनें')}
                <input type="file" accept="image/*" onChange={readFile} disabled={loading} className="sr-only" />
            </label>
            <div id="file-reader" className="hidden" />
        </div>
    );
};

export default Scanner;
