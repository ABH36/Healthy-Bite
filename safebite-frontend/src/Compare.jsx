import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getLanguage } from './utils/lang';
import { getVerdict, NUTRIENTS, LEVELS } from './utils/verdict';
import api from './utils/api';
import ProductImage from './ProductImage';

// Best first. "Unknown" is never recommended.
const RANK = { OK: 0, LIMIT: 1, AVOID: 2 };

const pickBetter = (a, b) => {
    const [ra, rb] = [a, b].map(p => RANK[p.status]);
    if (ra === undefined || rb === undefined) return null;
    if (ra !== rb) return ra < rb ? a : b;
    const highs = p => p.analysis.nutrients.filter(n => n.level === 'high').length;
    if (highs(a) === highs(b) || ra === RANK.AVOID) return null;
    return highs(a) < highs(b) ? a : b;
};

const Compare = () => {
    const second = useLocation().state?.product;
    const navigate = useNavigate();
    const lang = getLanguage();
    const t = (en, hi) => (lang === 'hi' ? hi : en);
    const [first, setFirst] = useState(() => JSON.parse(localStorage.getItem('safebite_compare_item') || 'null'));

    useEffect(() => { if (!first || !second) navigate('/', { replace: true }); }, [first, second, navigate]);
    // The family may have changed since the first scan
    const firstCode = first?.barcode;
    useEffect(() => {
        if (firstCode) api.get(`/api/products/barcode/${firstCode}`).then(({ data }) => setFirst(data.data)).catch(() => {});
    }, [firstCode]);
    if (!first || !second) return null;

    const items = [first, second];
    const better = pickBetter(first, second);

    return (
        <div className="min-h-full bg-[#0A0A0A] pb-10 max-w-md mx-auto">
            <div className="p-3 flex items-center gap-2">
                <button onClick={() => navigate(-1)} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-lg font-black text-white">{t('Compare', 'तुलना')}</h1>
            </div>

            <p className="mx-3 mb-4 p-4 rounded-2xl bg-white/5 border border-white/10 text-center text-white font-bold">
                {better ? `${t('Better for you', 'आपके लिए बेहतर')}: ${better.name}` : t('No clear winner. Look at the details.', 'कोई साफ़ विजेता नहीं। नीचे देखें।')}
            </p>

            <div className="grid grid-cols-2 gap-3 px-3">
                {items.map((p, i) => {
                    const verdict = getVerdict(p.status);
                    return (
                        <div key={i} className="bg-[#121212] rounded-2xl p-3 border border-white/5 min-w-0">
                            <ProductImage product={p} className="w-full aspect-square object-cover rounded-xl bg-white/5" />
                            <p className="text-sm font-bold text-white mt-2 line-clamp-2">{p.name}</p>
                            <p className={`text-lg font-black mt-2 ${verdict.text}`}>{verdict[lang]}</p>
                            {p.analysis.nutrients.map(n => (
                                <p key={n.key} className="text-sm text-gray-300 flex justify-between gap-2 mt-1">
                                    <span>{NUTRIENTS[n.key][lang]}</span>
                                    <span className={`font-bold ${LEVELS[n.level].text}`}>{LEVELS[n.level][lang]}</span>
                                </p>
                            ))}
                            <ul className="mt-3 space-y-1">
                                {(p.people || [{ analysis: p.analysis }]).flatMap(({ name, analysis }) => analysis.reasons.filter(r => ['avoid', 'check'].includes(r.level)).map(r => (name ? `${name}: ` : '') + r.title[lang]))
                                    .map(line => <li key={line} className="text-xs text-gray-300">{line}</li>)}
                            </ul>
                        </div>
                    );
                })}
            </div>

            <div className="p-3 mt-3">
                <button onClick={() => { localStorage.removeItem('safebite_compare_item'); navigate('/'); }} className="w-full bg-white text-black font-bold py-4 rounded-2xl">
                    {t('Done', 'हो गया')}
                </button>
            </div>
        </div>
    );
};

export default Compare;
