import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import api from './utils/api';
import { getLanguage } from './utils/lang';
import { getVerdict } from './utils/verdict';
import ProductImage from './ProductImage';

const SAVED = 'healthybite_guide';
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED)) || []; } catch { return []; } };

// "E621", "INS 621" and "621" all find 621
const findInGuide = (guide, query) => {
    const text = query.toLowerCase().trim();
    const code = text.replace(/^(?:ins|e)[\s-]*/, '');
    return guide.filter(g => g.name.toLowerCase().includes(text) || g.nameHi?.includes(text) || (/^\d/.test(code) && g.code?.startsWith(code))).slice(0, 15);
};

const IngredientGuide = () => {
    const navigate = useNavigate();
    const lang = getLanguage();
    const t = (en, hi) => (lang === 'hi' ? hi : en);

    const [guide, setGuide] = useState(loadSaved);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState(null);
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        api.get('/api/content/ingredients').then(({ data }) => {
            setGuide(data.data);
            localStorage.setItem(SAVED, JSON.stringify(data.data));
        }).catch(() => { /* offline: the saved copy is used */ });
        localStorage.removeItem('safebite_poison_db');
    }, []);

    const search = async (e) => {
        e.preventDefault();
        const text = query.trim();
        if (text.length < 2) return;
        setSearching(true);
        let products = [];
        try {
            products = (await api.get(`/api/products/search-ingredient?query=${encodeURIComponent(text)}`)).data.data;
        } catch { /* the guide still works without a connection */ }
        setResults({ entries: findInGuide(guide, text), products });
        setSearching(false);
    };

    return (
        <div className="min-h-full bg-[#0A0A0A] p-3 pb-10 max-w-md mx-auto">
            <div className="flex items-center gap-2 mb-3">
                <button onClick={() => navigate('/')} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-lg font-black text-white flex items-center gap-2"><BookOpen size={20} className="text-[#1DBF73]" /> {t('Ingredient guide', 'सामग्री गाइड')}</h1>
            </div>

            <form onSubmit={search} className="flex gap-2 mb-5">
                <input value={query} onChange={e => setQuery(e.target.value)} aria-label={t('Search', 'खोजें')} placeholder={t('INS 621, palm oil...', 'INS 621, palm oil...')}
                    className="flex-1 min-w-0 bg-[#121212] text-white p-3 rounded-xl border border-white/10 text-base" />
                <button type="submit" disabled={searching} aria-label={t('Search', 'खोजें')} className="bg-[#1DBF73] text-black px-4 rounded-xl disabled:opacity-50"><Search size={20} /></button>
            </form>

            {!results && <p className="text-sm text-gray-300">{t('Type the number or name you see on a pack. The guide also works offline.', 'पैकेट पर लिखा नंबर या नाम डालें। गाइड बिना इंटरनेट भी चलती है।')}</p>}

            {results?.entries.map(g => (
                <div key={g.code || g.name} className="bg-[#121212] border border-white/5 p-4 rounded-2xl mb-2">
                    <h2 className="text-white font-bold text-sm">{g.code && `INS ${g.code}: `}{(lang === 'hi' && g.nameHi) || g.name}</h2>
                    {g.detail && <p className="text-sm text-gray-300 mt-1">{g.detail[lang]}</p>}
                    {g.source && <a href={g.source.url} target="_blank" rel="noreferrer" className="text-xs text-gray-400 underline">{t('Source', 'स्रोत')}: {g.source.name}</a>}
                </div>
            ))}

            {results?.products.length > 0 && <h2 className="text-sm font-bold text-gray-300 mt-5 mb-2">{t('Products with it', 'जिन प्रोडक्ट में है')}</h2>}
            {results?.products.map(p => {
                const verdict = getVerdict(p.analysis.status);
                return (
                    <button key={p.barcode} onClick={() => navigate('/result', { state: { product: p, barcode: p.barcode, fromLibrary: true } })} className="w-full flex items-center gap-3 bg-white/5 p-2 rounded-xl mb-2 text-left">
                        <ProductImage product={p} className="w-12 h-12 rounded-lg object-cover" />
                        <span className="flex-1 min-w-0">
                            <span className="block text-white font-bold text-sm truncate">{p.name}</span>
                            <span className={`block text-sm font-bold ${verdict.text}`}>{verdict[lang]}</span>
                        </span>
                    </button>
                );
            })}

            {results && results.entries.length === 0 && results.products.length === 0 && <p className="text-sm text-gray-300 text-center py-10">{t('Nothing found.', 'कुछ नहीं मिला।')}</p>}
        </div>
    );
};

export default IngredientGuide;
