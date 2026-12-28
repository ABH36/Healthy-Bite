import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Camera, Keyboard, X } from 'lucide-react';
import api from './utils/api';
import { getLanguage } from './utils/lang';
import { saveToHistory } from './utils/history';
import { toJpeg } from './utils/photo';

const MAX_PHOTOS = 3;
const EMPTY = { name: '', brand: '', ingredients: '', nutrition: { sugars: '', saturates: '', salt: '' }, isDrink: false };
const FIELD = 'mt-1 w-full p-3 bg-black border border-white/20 rounded-xl text-white text-base font-normal';

const ERRORS = {
    DAILY_LIMIT: ['You have used all photo reads for today. You can type the label.', 'आज के सभी फ़ोटो पूरे हो गए। आप लेबल टाइप कर सकते हैं।'],
    MONTHLY_LIMIT: ['Photo reading is paused. You can type the label.', 'फ़ोटो पढ़ना अभी रुका हुआ है। आप लेबल टाइप कर सकते हैं।'],
    AI_OFF: ['Photo reading is not available. You can type the label.', 'फ़ोटो पढ़ना उपलब्ध नहीं है। आप लेबल टाइप कर सकते हैं।'],
    NOT_A_LABEL: ['We could not see a food label. Take the photo closer, in good light.', 'खाने का लेबल नहीं दिखा। पास से और अच्छी रोशनी में फ़ोटो लें।'],
    NOT_READABLE: ['Please write the ingredients in English.', 'कृपया सामग्री अंग्रेज़ी में लिखें।']
};

const LabelPage = () => {
    const navigate = useNavigate();
    const { barcode, name: knownName, onlyNumbers } = useLocation().state || {};
    const lang = getLanguage();
    const t = (en, hi) => (lang === 'hi' ? hi : en);

    const [photos, setPhotos] = useState([]);
    const [form, setForm] = useState(null); // null while taking photos
    const [notes, setNotes] = useState(null); // what to warn about after an AI read
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    if (!barcode) return <Navigate to="/scan" replace />;

    const explain = (e) => {
        const [en, hi] = ERRORS[e.response?.data?.code] || ['That did not work. Try again, or type the label.', 'यह नहीं हो पाया। फिर कोशिश करें या लेबल टाइप करें।'];
        setError(t(en, hi));
    };

    const addPhotos = async (e) => {
        const files = [...e.target.files].slice(0, MAX_PHOTOS - photos.length);
        e.target.value = '';
        setError('');
        try {
            const added = await Promise.all(files.map(toJpeg));
            setPhotos(old => [...old, ...added].slice(0, MAX_PHOTOS));
        } catch { setError(t('This photo could not be opened. Please take another one.', 'यह फ़ोटो नहीं खुली। कृपया दूसरी लें।')); }
    };

    const read = async () => {
        setBusy(true);
        setError('');
        try {
            const { data } = (await api.post('/api/labels/read', { images: photos }, { timeout: 100000 })).data;
            const shown = Object.fromEntries(Object.entries(data.nutrition).map(([key, value]) => [key, value ?? '']));
            setForm({ name: data.name || knownName || '', brand: data.brand, ingredients: data.ingredients, nutrition: shown, isDrink: data.isDrink });
            setNotes({ complete: data.complete, translated: data.translated });
        } catch (e) { explain(e); }
        finally { setBusy(false); }
    };

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            const { data } = await api.post('/api/labels', onlyNumbers ? { barcode, nutrition: form.nutrition } : { barcode, ...form });
            saveToHistory(barcode, data.data);
            navigate('/result', { replace: true, state: { product: data.data, alternatives: data.alternatives, barcode } });
        } catch (err) { explain(err); setBusy(false); }
    };

    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
    const number = (key, label) => (
        <label className="text-xs font-bold text-gray-200">{label}
            <input type="number" inputMode="decimal" min="0" max="100" step="any" value={form.nutrition[key]} className={FIELD}
                onChange={e => setForm({ ...form, nutrition: { ...form.nutrition, [key]: e.target.value } })} />
        </label>
    );

    return (
        <div className="min-h-full bg-[#0A0A0A] p-3 pb-10 max-w-md mx-auto">
            <div className="flex items-center gap-2 mb-2">
                <button onClick={() => (form ? setForm(null) : navigate('/scan'))} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-lg font-black text-white">{form ? t('Compare with the pack', 'पैकेट से मिलाएं') : t('Show us the label', 'हमें लेबल दिखाएं')}</h1>
            </div>

            {!form && (
                <div className="space-y-4 px-1">
                    <p className="text-sm text-gray-200">{onlyNumbers
                        ? t(`Take a clear photo of the nutrition table of ${knownName}.`, `${knownName} की पोषण तालिका की साफ़ फ़ोटो लें।`)
                        : t('Take a clear photo of the ingredients and one of the nutrition table.', 'सामग्री की एक साफ़ फ़ोटो लें और एक पोषण तालिका की।')}</p>
                    <div className="grid grid-cols-3 gap-2">
                        {photos.map((data, i) => (
                            <div key={i} className="relative aspect-square">
                                <img src={`data:image/jpeg;base64,${data}`} alt={`${t('Photo', 'फ़ोटो')} ${i + 1}`} className="w-full h-full object-cover rounded-xl" />
                                <button onClick={() => setPhotos(photos.filter((_, k) => k !== i))} disabled={busy} aria-label={t('Remove photo', 'फ़ोटो हटाएं')} className="absolute top-1 right-1 p-2 rounded-full bg-black/80 text-white"><X size={16} /></button>
                            </div>
                        ))}
                        {photos.length < MAX_PHOTOS && (
                            <label className="aspect-square rounded-xl border border-dashed border-white/40 flex flex-col items-center justify-center gap-1 text-white text-xs font-bold cursor-pointer">
                                <Camera size={26} />{t('Add photo', 'फ़ोटो जोड़ें')}
                                <input type="file" accept="image/*" multiple disabled={busy} onChange={addPhotos} className="sr-only" />
                            </label>
                        )}
                    </div>
                    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                    <button onClick={read} disabled={busy || photos.length === 0} className="w-full bg-[#1DBF73] text-black py-4 rounded-xl font-black disabled:opacity-40">
                        {busy ? t('Reading, up to a minute...', 'पढ़ रहे हैं, एक मिनट तक...') : t('Read the label', 'लेबल पढ़ें')}
                    </button>
                    <button onClick={() => { setNotes(null); setForm({ ...EMPTY, name: knownName || '' }); }} disabled={busy} className="w-full py-3 rounded-xl border border-white/20 text-white font-bold flex items-center justify-center gap-2">
                        <Keyboard size={18} />{t('Type it instead', 'खुद टाइप करें')}
                    </button>
                    <p className="text-xs text-gray-400">
                        {t('The photos are read by Gemini, an AI from Google. We do not keep them. Please do not photograph people.', 'फ़ोटो Google का AI, Gemini, पढ़ता है। हम उन्हें नहीं रखते। कृपया लोगों की फ़ोटो न लें।')}{' '}
                        <a href="/privacy-policy" target="_blank" rel="noreferrer" className="underline">{t('Privacy policy', 'प्राइवेसी पॉलिसी')}</a>
                    </p>
                </div>
            )}

            {form && (
                <form onSubmit={save} className="space-y-4 px-1">
                    {notes && (
                        <p className={`flex gap-3 text-sm p-3 rounded-xl border ${notes.complete || onlyNumbers ? 'text-blue-100 bg-blue-900/40 border-blue-500/30' : 'text-yellow-100 bg-yellow-900/40 border-yellow-500/40'}`}>
                            <AlertTriangle size={20} className="shrink-0" />
                            <span>
                                {notes.complete || onlyNumbers
                                    ? t('An AI read this from your photo. It can make mistakes. Please compare it with the pack.', 'यह AI ने आपकी फ़ोटो से पढ़ा है। इसमें गलती हो सकती है। कृपया पैकेट से मिलाएं।')
                                    : t('Part of the ingredient list was not readable. Take a better photo, or add the missing words.', 'सामग्री का कुछ हिस्सा पढ़ा नहीं गया। बेहतर फ़ोटो लें या छूटे हुए शब्द जोड़ें।')}
                                {notes.translated && !onlyNumbers && ` ${t('It was translated to English.', 'इसका अंग्रेज़ी में अनुवाद किया गया है।')}`}
                            </span>
                        </p>
                    )}
                    {!onlyNumbers && <>
                    <label className="block text-sm font-bold text-white">{t('Product name', 'प्रोडक्ट का नाम')}<input required maxLength={200} value={form.name} onChange={set('name')} className={FIELD} /></label>
                    <label className="block text-sm font-bold text-white">{t('Brand', 'ब्रांड')}<input maxLength={100} value={form.brand} onChange={set('brand')} className={FIELD} /></label>
                    <label className="block text-sm font-bold text-white">{t('Ingredients, with "Contains" and "May contain"', 'सामग्री, "Contains" और "May contain" के साथ')}
                        <textarea required maxLength={6000} rows={8} value={form.ingredients} onChange={set('ingredients')} className={FIELD} />
                    </label>
                    </>}
                    <fieldset>
                        <legend className="text-sm font-bold text-white mb-1">{t('In 100 g or 100 ml. Leave empty if not printed.', '100 ग्राम या 100 मिली में। न लिखा हो तो खाली छोड़ें।')}</legend>
                        <div className="grid grid-cols-3 gap-2">
                            {number('sugars', t('Sugar (g)', 'चीनी (g)'))}
                            {number('saturates', t('Sat. fat (g)', 'सैचु. फैट (g)'))}
                            {number('salt', t('Salt (g)', 'नमक (g)'))}
                        </div>
                        <p className="text-xs text-gray-400 mt-1">{t('Salt: 400 mg sodium is 1 g salt.', 'नमक: 400 mg सोडियम यानी 1 g नमक।')}</p>
                    </fieldset>
                    {!onlyNumbers && <label className="flex gap-3 text-sm text-white"><input type="checkbox" checked={form.isDrink} onChange={e => setForm({ ...form, isDrink: e.target.checked })} className="w-5 h-5 accent-[#1DBF73]" />{t('This is a drink', 'यह पीने की चीज़ है')}</label>}
                    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                    <button type="submit" disabled={busy || (onlyNumbers && Object.values(form.nutrition).every(v => v === ''))} className="w-full bg-[#1DBF73] text-black py-4 rounded-xl font-black disabled:opacity-50">{busy ? t('Checking...', 'जांच रहे हैं...') : t('It matches the pack', 'यह पैकेट से मिलता है')}</button>
                </form>
            )}
        </div>
    );
};

export default LabelPage;
