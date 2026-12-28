import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import api from './utils/api';

const EMPTY = { healthRating: 5, tasteRating: 5, comment: '' };

const Reviews = ({ barcode, lang }) => {
    const [reviews, setReviews] = useState([]);
    const [summary, setSummary] = useState(null);
    const [draft, setDraft] = useState(null);
    const [posting, setPosting] = useState(false);
    const t = (en, hi) => (lang === 'hi' ? hi : en);

    const load = useCallback(async () => {
        try {
            const { data } = await api.get(`/api/reviews/${barcode}`);
            setReviews(data.data);
            setSummary(data.summary);
        } catch (e) { console.warn('Reviews not loaded', e.message); }
    }, [barcode]);

    useEffect(() => { load(); }, [load]);

    const submit = async (e) => {
        e.preventDefault();
        setPosting(true);
        try {
            await api.post('/api/reviews', { barcode, ...draft });
            setDraft(null);
            await load();
        } catch { alert(t('Could not post the review.', 'रिव्यू पोस्ट नहीं हुआ।')); }
        finally { setPosting(false); }
    };

    const rating = (key, label) => (
        <label className="text-sm text-gray-300">
            {label}
            <select value={draft[key]} onChange={e => setDraft({ ...draft, [key]: Number(e.target.value) })}
                className="mt-1 w-full bg-black border border-white/10 rounded-xl p-3 text-white">
                {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5</option>)}
            </select>
        </label>
    );

    return (
        <section className="bg-[#121212] rounded-2xl p-4 border border-white/5">
            <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-white text-base flex items-center gap-2"><MessageCircle size={18} /> {t('Reviews', 'रिव्यू')}</h2>
                <button onClick={() => setDraft(draft ? null : EMPTY)} className="text-sm font-bold text-[#1DBF73] px-3 py-2">
                    {draft ? t('Cancel', 'रद्द करें') : t('Write', 'लिखें')}
                </button>
            </div>
            {summary?.total > 0 && (
                <p className="text-sm text-gray-300 mb-3">
                    {t('Health', 'सेहत')} {summary.avgHealth}/5 · {t('Taste', 'स्वाद')} {summary.avgTaste}/5 · {summary.total}
                </p>
            )}
            {draft && (
                <form onSubmit={submit} className="mb-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        {rating('healthRating', t('Health', 'सेहत'))}
                        {rating('tasteRating', t('Taste', 'स्वाद'))}
                    </div>
                    <textarea required maxLength={500} value={draft.comment} onChange={e => setDraft({ ...draft, comment: e.target.value })}
                        aria-label={t('Your review', 'आपका रिव्यू')} placeholder={t('What did you think?', 'आपको कैसा लगा?')}
                        className="w-full bg-black border border-white/10 rounded-xl p-3 text-white text-sm h-24" />
                    <p className="text-xs text-gray-400">{t('Everyone can see your review with the name from your profile.', 'आपका रिव्यू प्रोफ़ाइल के नाम के साथ सबको दिखेगा।')}</p>
                    <button type="submit" disabled={posting} className="w-full bg-[#1DBF73] text-black font-bold py-3 rounded-xl disabled:opacity-50">
                        {t('Post review', 'पोस्ट करें')}
                    </button>
                </form>
            )}
            {reviews.length === 0 && !draft && <p className="text-sm text-gray-400">{t('No reviews yet.', 'अभी कोई रिव्यू नहीं।')}</p>}
            <ul className="space-y-3">
                {reviews.map(r => (
                    <li key={r._id} className="border-t border-white/5 pt-3">
                        <p className="text-sm font-bold text-white">{r.userName}</p>
                        <p className="text-xs text-gray-400">{t('Health', 'सेहत')} {r.healthRating} · {t('Taste', 'स्वाद')} {r.tasteRating}</p>
                        <p className="text-sm text-gray-300 mt-1">{r.comment}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
};

export default Reviews;
