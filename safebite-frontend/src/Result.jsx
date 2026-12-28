import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Flag, Leaf, Plus, Camera, Scale, Search, Share2, X } from 'lucide-react';
import api from './utils/api';
import { getLanguage } from './utils/lang';
import { getVerdict, getReasonStyle, NUTRIENTS, LEVELS } from './utils/verdict';
import ProductImage from './ProductImage';
import Reviews from './Reviews';
import KeepAtHome from './KeepAtHome';

const ISSUES = [
    ['Wrong Ingredients', 'गलत सामग्री'],
    ['Incorrect Risk', 'गलत नतीजा'],
    ['Barcode Error', 'बारकोड गलत'],
    ['Other', 'अन्य']
];

const NotFound = ({ barcode, t }) => {
    const navigate = useNavigate();
    const [state, setState] = useState('idle');

    const request = async () => {
        setState('sending');
        try {
            await api.post('/api/report', { barcode, issueType: 'Other', description: 'MISSING PRODUCT' });
            setState('sent');
        } catch (e) { setState(e.response?.status === 400 ? 'sent' : 'failed'); } // 400: already asked
    };

    return (
        <div className="min-h-full bg-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center">
            <Search size={48} className="text-gray-400 mb-6" />
            <h1 className="text-2xl font-black text-white mb-2">{t('Product not found', 'प्रोडक्ट नहीं मिला')}</h1>
            <p className="text-gray-300 text-sm mb-8">{t('We do not know this product yet, so we cannot say if it suits you. Please read the pack.', 'यह प्रोडक्ट अभी हमारे पास नहीं है, इसलिए हम नहीं बता सकते कि यह आपके लिए ठीक है या नहीं। कृपया पैकेट पढ़ें।')}</p>
            {barcode && <button onClick={() => navigate('/label', { state: { barcode } })} className="w-full max-w-xs bg-[#1DBF73] text-black py-4 rounded-2xl font-bold mb-3 flex items-center justify-center gap-2"><Camera size={20} />{t('Check it with a photo', 'फ़ोटो से जांचें')}</button>}
            <button onClick={() => navigate('/scan')} className="w-full max-w-xs bg-white/10 text-white py-4 rounded-2xl font-bold mb-3">{t('Scan another', 'दूसरा स्कैन करें')}</button>
            {barcode && (
                <button onClick={request} disabled={state === 'sending' || state === 'sent'} className="w-full max-w-xs py-3 text-sm text-gray-200 border border-white/10 rounded-2xl">
                    {state === 'sent' ? t('Thank you, we got it', 'धन्यवाद, हमें मिल गया') : state === 'failed' ? t('Not sent. Try again', 'नहीं गया, फिर कोशिश करें') : t('Ask us to add it', 'इसे जोड़ने को कहें')}
                </button>
            )}
        </div>
    );
};

const Reason = ({ reason, lang }) => {
    const { icon: Icon, text } = getReasonStyle(reason.level);
    return (
        <li className="flex gap-3 py-3 border-t border-white/5 first:border-0">
            <Icon size={20} className={`${text} shrink-0 mt-0.5`} />
            <div className="min-w-0">
                <p className="text-sm font-bold text-white">{reason.title[lang]}</p>
                <p className="text-sm text-gray-300 break-words">{reason.detail[lang]}</p>
                {reason.source && (
                    <a href={reason.source.url} target="_blank" rel="noreferrer" className="text-xs text-gray-400 underline">
                        {lang === 'hi' ? 'स्रोत' : 'Source'}: {reason.source.name}
                    </a>
                )}
            </div>
        </li>
    );
};

const ReportModal = ({ product, t, onClose }) => {
    const [issueType, setIssueType] = useState(ISSUES[0][0]);
    const [description, setDescription] = useState('');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setSending(true);
        try {
            await api.post('/api/report', { barcode: product.barcode, productName: product.name, issueType, description });
            setMessage(t('Thank you. We will check it.', 'धन्यवाद। हम जांच करेंगे।'));
            setTimeout(onClose, 1500);
        } catch (err) {
            setMessage(err.response?.status === 400 ? t('You already reported this.', 'आप यह पहले बता चुके हैं।') : t('Not sent. Please try again.', 'नहीं गया। फिर कोशिश करें।'));
            setSending(false);
        }
    };

    return (
        <div role="dialog" aria-modal="true" aria-label={t('Report a mistake', 'गलती बताएं')} className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80">
            <form onSubmit={submit} className="bg-[#121212] rounded-2xl w-full max-w-sm p-5 border border-white/10 space-y-4">
                <div className="flex justify-between items-center">
                    <h2 className="font-bold text-lg text-white">{t('Report a mistake', 'गलती बताएं')}</h2>
                    <button type="button" onClick={onClose} aria-label={t('Close', 'बंद करें')} className="p-2"><X size={20} className="text-gray-300" /></button>
                </div>
                <select aria-label={t('What is wrong?', 'क्या गलत है?')} value={issueType} onChange={e => setIssueType(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl p-3 text-white">
                    {ISSUES.map(([value, hi]) => <option key={value} value={value}>{t(value, hi)}</option>)}
                </select>
                <textarea maxLength={300} aria-label={t('Details', 'विवरण')} placeholder={t('Details', 'विवरण')} value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl p-3 text-white h-24" />
                {message && <p role="status" className="text-sm text-gray-200">{message}</p>}
                <button type="submit" disabled={sending} className="w-full bg-[#1DBF73] text-black font-bold py-3 rounded-xl disabled:opacity-50">{t('Send', 'भेजें')}</button>
            </form>
        </div>
    );
};

const Result = ({ state }) => {
    const navigate = useNavigate();
    const lang = getLanguage();
    const t = (en, hi) => (lang === 'hi' ? hi : en);

    const product = state?.product;
    const [logged, setLogged] = useState(false);
    const [reporting, setReporting] = useState(false);
    const [compareItem] = useState(() => JSON.parse(localStorage.getItem('safebite_compare_item') || 'null'));

    // Start with the person who has the biggest problem
    const people = product?.people;
    const [personId, setPersonId] = useState(() => people?.find(p => p.analysis.status === product.status)?.id);
    const status = product?.status;
    useEffect(() => {
        if (status === 'AVOID') navigator.vibrate?.([300, 150, 300]);
    }, [status]);

    if (!product) return <NotFound barcode={state?.barcode} t={t} />;

    const { ingredients } = product;
    const person = people?.find(p => p.id === personId);
    const analysis = person?.analysis || product.analysis;
    const nameOf = (p) => (p.id === 'me' && p.name === 'User' ? t('You', 'आप') : p.name);
    const affected = people?.filter(p => p.analysis.status === status) || [];
    const verdict = getVerdict(status);
    const VerdictIcon = verdict.icon;
    const alternatives = state.alternatives || [];
    const main = analysis.reasons[0];

    const log = async () => {
        try {
            await api.post('/api/user/log', { barcode: product.barcode });
            setLogged(true);
            navigator.vibrate?.(20);
        } catch { alert(t('Could not save. Please try again.', 'सेव नहीं हुआ। फिर कोशिश करें।')); }
    };

    const share = async () => {
        const text = `${product.name}: ${verdict[lang]}${main && !people ? ` (${main.title[lang]})` : ''}. HealthyBite`; // never a family member's needs
        try {
            if (navigator.share) await navigator.share({ title: 'HealthyBite', text, url: window.location.origin });
            else { await navigator.clipboard.writeText(`${text} ${window.location.origin}`); alert(t('Copied', 'कॉपी हो गया')); }
        } catch { /* the user closed the share sheet */ }
    };

    const compare = () => {
        if (compareItem && compareItem.barcode !== product.barcode) return navigate('/compare', { state: { product } });
        localStorage.setItem('safebite_compare_item', JSON.stringify(product));
        alert(t('Now scan the second product.', 'अब दूसरा प्रोडक्ट स्कैन करें।'));
        navigate('/scan');
    };

    const action = 'flex-1 flex items-center justify-center gap-2 px-3 py-3 rounded-xl font-bold text-sm';

    return (
        <div className="w-full bg-[#0A0A0A] min-h-full pb-10">
            <header className={`border-b rounded-b-3xl pb-6 ${verdict.panel}`}>
                <div className="p-3 flex items-center justify-between">
                    <button onClick={() => (state.fromLibrary ? navigate('/library') : navigate(-1))} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                    <button onClick={() => setReporting(true)} aria-label={t('Report a mistake', 'गलती बताएं')} className="p-3 text-gray-200"><Flag size={20} /></button>
                </div>
                <div className="flex flex-col items-center px-6 text-center">
                    <VerdictIcon size={52} className={verdict.text} />
                    <h1 className={`text-3xl font-black mt-2 ${verdict.text}`}>{verdict[lang]}</h1>
                    {affected.length > 0 && <p className="text-white font-bold text-base mt-1">{affected.length === people.length ? t('For everyone', 'सबके लिए') : affected.map(nameOf).join(', ')}</p>}
                    {!people && main && status !== 'OK' && <p className="text-white font-bold text-base mt-1">{main.title[lang]}</p>}
                    <p className="text-gray-200 text-sm mt-2">{product.name}{product.brand && ` · ${product.brand}`}</p>
                </div>
            </header>

            <div className="px-3 mt-4 space-y-3 max-w-md mx-auto">
                {state.saved && <p role="status" className="text-sm text-yellow-200 bg-yellow-900/40 border border-yellow-500/30 rounded-2xl p-3">{t('No connection. This is a saved answer and may not match your family list any more.', 'इंटरनेट नहीं है। यह सेव किया हुआ जवाब है और अब आपके परिवार की सूची से मेल न खाए।')}</p>}
                {people && (
                    <section aria-label={t('Your family', 'आपका परिवार')} className="bg-[#121212] rounded-2xl p-2 border border-white/5">
                        {people.map(p => {
                            const v = getVerdict(p.analysis.status);
                            return (
                                <button key={p.id} aria-pressed={p.id === personId} onClick={() => setPersonId(p.id)} className={`w-full flex items-center gap-3 p-3 rounded-xl text-left ${p.id === personId ? 'bg-white/10' : ''}`}>
                                    <v.icon size={20} className={`${v.text} shrink-0`} />
                                    <span className="flex-1 min-w-0 font-bold text-white text-sm break-words">{nameOf(p)}</span>
                                    <span className={`text-sm font-bold ${v.text}`}>{v[lang]}</span>
                                </button>
                            );
                        })}
                    </section>
                )}
                <div className="flex gap-2">
                    <button onClick={log} disabled={logged} className={`${action} ${logged ? 'bg-white/10 text-white' : 'bg-white text-black'}`}>
                        {logged ? <Check size={18} /> : <Plus size={18} />} {logged ? t('Added', 'जुड़ गया') : t('I ate this', 'मैंने खाया')}
                    </button>
                    <button onClick={share} className={`${action} bg-[#1DBF73] text-black`}><Share2 size={18} /> {t('Share', 'शेयर')}</button>
                </div>

                {!product.analysis.isEdible ? null : <KeepAtHome product={product} />}

                {(ingredients.length === 0 || product.source === 'label') && analysis.isEdible && (
                    <button onClick={() => navigate('/label', { state: { barcode: product.barcode, name: product.name } })} className={`${action} w-full bg-white/5 text-white border border-white/20`}>
                        <Camera size={18} /> {product.source === 'label' ? t('Read the pack again', 'पैकेट फिर से पढ़ें') : t('Add the ingredients with a photo', 'फ़ोटो से सामग्री जोड़ें')}
                    </button>
                )}

                {ingredients.length > 0 && product.source !== 'label' && analysis.nutrients.some(n => n.level === 'unknown') && (
                    <button onClick={() => navigate('/label', { state: { barcode: product.barcode, name: product.name, onlyNumbers: true } })} className={`${action} w-full bg-white/5 text-white border border-white/20`}>
                        <Camera size={18} /> {t('Add the missing numbers from the pack', 'पैकेट से छूटे हुए नंबर जोड़ें')}
                    </button>
                )}

                <section className="bg-[#121212] rounded-2xl p-4 border border-white/5">
                    <h2 className="font-bold text-white text-base mb-1">{person ? `${t('Why', 'क्यों')}: ${nameOf(person)}` : t('Why', 'क्यों')}</h2>
                    {analysis.reasons.length > 0
                        ? <ul>{analysis.reasons.map((r, i) => <Reason key={`${r.code}-${i}`} reason={r} lang={lang} />)}</ul>
                        : <p className="text-sm text-gray-300">{t('Sugar, saturated fat and salt are not high.', 'चीनी, सैचुरेटेड फैट और नमक ज़्यादा नहीं है।')}</p>}
                </section>

                {analysis.nutrients.length > 0 && (
                    <section className="grid grid-cols-3 gap-2">
                        {analysis.nutrients.map(n => (
                            <div key={n.key} className="bg-[#121212] rounded-2xl p-3 border border-white/5 text-center">
                                <p className="text-xs text-gray-300">{NUTRIENTS[n.key][lang]}</p>
                                <p className={`text-base font-black ${LEVELS[n.level].text}`}>{LEVELS[n.level][lang]}</p>
                                {n.amount !== null && <p className="text-xs text-gray-400">{n.perGlass !== undefined ? `${n.perGlass} g / 250 ml` : `${n.amount} g / 100 g`}</p>}
                            </div>
                        ))}
                    </section>
                )}

                {alternatives.length > 0 && (
                    <section className="bg-[#121212] rounded-2xl p-4 border border-white/5">
                        <h2 className="font-bold text-white text-base flex items-center gap-2 mb-2"><Leaf size={18} className="text-[#1DBF73]" /> {people ? t('OK for the whole family', 'पूरे परिवार के लिए ठीक') : t('Better options for you', 'आपके लिए बेहतर विकल्प')}</h2>
                        {alternatives.map(alt => (
                            <button key={alt.barcode} onClick={() => navigate('/result', { state: { product: alt, barcode: alt.barcode } })} className="w-full flex items-center gap-3 py-2 text-left">
                                <ProductImage product={alt} className="w-12 h-12 rounded-xl object-cover bg-white/5" />
                                <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-bold text-white truncate">{alt.name}</span>
                                    <span className="block text-xs text-gray-400 truncate">{alt.brand}</span>
                                </span>
                                <ArrowRight size={18} className="text-gray-400" />
                            </button>
                        ))}
                    </section>
                )}

                <details className="bg-[#121212] rounded-2xl p-4 border border-white/5">
                    <summary className="font-bold text-white text-base cursor-pointer">{t('Ingredients', 'सामग्री')} ({ingredients.length})</summary>
                    <p className="text-sm text-gray-300 mt-3 leading-relaxed">{ingredients.join(', ') || t('Not available', 'उपलब्ध नहीं')}</p>
                    {analysis.additives.some(a => a.name) && (
                        <ul className="mt-3 text-sm text-gray-300 space-y-1">
                            {analysis.additives.filter(a => a.name).map(a => <li key={a.code}>INS {a.code}: {a.name}</li>)}
                        </ul>
                    )}
                </details>

                <button onClick={compare} className={`${action} w-full bg-white/5 text-white border border-white/10`}>
                    <Scale size={18} /> {compareItem && compareItem.barcode !== product.barcode ? `${t('Compare with', 'तुलना करें:')} ${compareItem.name}` : t('Compare with another', 'दूसरे से तुलना करें')}
                </button>

                <Reviews key={product.barcode} barcode={product.barcode} lang={lang} />

                <p className="text-xs text-gray-400 text-center px-4 pt-2">
                    {t('Based on the label information we have. Recipes change, so always check the pack. This is not medical advice.', 'यह हमारे पास मौजूद लेबल की जानकारी पर आधारित है। रेसिपी बदल सकती है, हमेशा पैकेट देखें। यह डॉक्टरी सलाह नहीं है।')}
                    {product.source === 'label' && ` ${t('You added this label yourself.', 'यह लेबल आपने खुद जोड़ा है।')}`}
                    {product.source === 'openfoodfacts' && <> {t('Product data', 'प्रोडक्ट डेटा')}: <a className="underline" href="https://openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a> (ODbL).</>}
                </p>
            </div>

            {reporting && <ReportModal product={product} t={t} onClose={() => setReporting(false)} />}
        </div>
    );
};

// A new product starts with a fresh page: nobody selected, nothing logged
const ResultPage = () => {
    const { state } = useLocation();
    return <Result key={state?.barcode} state={state} />;
};

export default ResultPage;
