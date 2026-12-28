import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from './utils/api';
import { getLanguage } from './utils/lang';
import { getVerdict } from './utils/verdict';
import { lastDays } from './utils/days';

const ORDER = ['OK', 'LIMIT', 'AVOID', 'UNKNOWN'];

const Dashboard = () => {
    const navigate = useNavigate();
    const lang = getLanguage();
    const t = (en, hi) => (lang === 'hi' ? hi : en);
    const [log, setLog] = useState(null);
    const [streak, setStreak] = useState(0);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        api.get('/api/user/me').then(({ data }) => { setLog(data.data.dailyLog || []); setStreak(data.data.currentStreak); }).catch(() => setFailed(true));
    }, []);

    const week = lastDays(7).map(date => ({ date, products: log?.find(d => d.date === date)?.products || [] }));
    const all = week.flatMap(d => d.products);
    const count = (products, status) => products.filter(p => (p.verdict || 'UNKNOWN') === status).length;
    const most = Math.max(1, ...week.map(d => d.products.length));
    const less = count(all, 'LIMIT') + count(all, 'AVOID');

    return (
        <div className="min-h-full bg-[#0A0A0A] p-3 pb-10 max-w-md mx-auto">
            <div className="flex items-center gap-2 mb-3">
                <button onClick={() => navigate('/')} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-lg font-black text-white">{t('Last 7 days', 'पिछले 7 दिन')}</h1>
            </div>

            {failed && <p role="alert" className="text-sm text-gray-300 p-4">{t('Could not load. Check your internet.', 'लोड नहीं हुआ। इंटरनेट देखें।')}</p>}
            {!failed && !log && <p className="text-sm text-gray-300 p-4">{t('Loading...', 'लोड हो रहा है...')}</p>}

            {log && (
                <div className="space-y-3">
                    <p className="bg-[#121212] border border-white/5 rounded-2xl p-4 text-white font-bold">
                        {all.length === 0
                            ? t('Nothing logged yet. Tap "I ate this" after a scan.', 'अभी कुछ नहीं जुड़ा। स्कैन के बाद "मैंने खाया" दबाएं।')
                            : t(`${less} of ${all.length} items were ones to have less of.`, `${all.length} में से ${less} चीज़ें कम खाने वाली थीं।`)}
                    </p>

                    {streak > 1 && <p className="text-sm text-gray-300 px-1">{t(`${streak} days in a row`, `लगातार ${streak} दिन`)}</p>}

                    <div className="bg-[#121212] border border-white/5 rounded-2xl p-4">
                        <div className="flex items-end justify-between gap-2 h-32">
                            {week.map(day => (
                                <div key={day.date} className="flex-1 h-full flex flex-col justify-end items-center gap-1" aria-label={`${day.date}: ${day.products.length}`}>
                                    <div className="w-full flex flex-col-reverse rounded overflow-hidden" style={{ height: `${(day.products.length / most) * 80}%` }}>
                                        {ORDER.map(s => count(day.products, s) > 0 && <div key={s} className={getVerdict(s).bar} style={{ flexGrow: count(day.products, s) }} />)}
                                    </div>
                                    <span className="text-xs text-gray-400">{Number(day.date.slice(-2))}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <ul className="bg-[#121212] border border-white/5 rounded-2xl p-4 space-y-2">
                        {ORDER.map(s => (
                            <li key={s} className="flex justify-between text-sm">
                                <span className="flex items-center gap-2 text-gray-200"><span className={`w-3 h-3 rounded-sm ${getVerdict(s).bar}`} />{getVerdict(s)[lang]}</span>
                                <span className="font-bold text-white">{count(all, s)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
