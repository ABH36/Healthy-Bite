import React, { useCallback, useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from './utils/api';
import { t } from './utils/lang';
import { today } from './utils/days';
import { describeExpiry, showDay } from './utils/expiry';
import ProductImage from './ProductImage';
import Reminders from './Reminders';

const INPUT = 'w-full bg-black border border-white/20 rounded-xl p-3 text-white text-base [color-scheme:dark]';

const Stock = () => {
    const navigate = useNavigate();
    const [items, setItems] = useState(null);
    const [failed, setFailed] = useState(false);
    const [name, setName] = useState('');
    const [expiresOn, setExpiresOn] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setFailed(false);
        try { setItems((await api.get('/api/stock')).data.data); }
        catch { setFailed(true); }
    }, []);
    useEffect(() => { load(); }, [load]);

    const run = async (request) => {
        setBusy(true);
        setError('');
        try { await request(); await load(); return true; }
        catch { setError(t('Not saved. Check your internet and try again.', 'सेव नहीं हुआ। इंटरनेट देखें और फिर कोशिश करें।')); return false; }
        finally { setBusy(false); }
    };

    const add = async (e) => {
        e.preventDefault();
        if (await run(() => api.post('/api/stock', { name, expiresOn: expiresOn || undefined }))) { setName(''); setExpiresOn(''); }
    };

    return (
        <div className="p-4 pb-10 max-w-md mx-auto space-y-4">
            <header>
                <h1 className="text-2xl font-black text-white">{t('At home', 'घर में')}</h1>
                <p className="text-sm text-gray-300">{t('What expires first is at the top.', 'जो पहले खराब होगा, वह सबसे ऊपर है।')}</p>
            </header>

            <form onSubmit={add} className="bg-[#121212] border border-white/10 rounded-2xl p-4 space-y-3">
                <label className="block text-sm font-bold text-white">{t('Add something', 'कुछ जोड़ें')}
                    <input required maxLength={200} value={name} onChange={e => setName(e.target.value)} placeholder={t('Milk, bread, atta...', 'दूध, ब्रेड, आटा...')} className={`${INPUT} mt-1 font-normal`} />
                </label>
                <label className="block text-sm font-bold text-white">{t('Expiry date (optional)', 'एक्सपायरी तारीख (ज़रूरी नहीं)')}
                    <input type="date" min={today()} max="2099-12-31" value={expiresOn} onChange={e => setExpiresOn(e.target.value)} className={`${INPUT} mt-1 font-normal`} />
                </label>
                <button type="submit" disabled={busy} className="w-full bg-[#1DBF73] text-black font-black py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"><Plus size={18} />{t('Add', 'जोड़ें')}</button>
            </form>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

            {failed && (
                <div role="alert" className="text-sm text-gray-200 space-y-3">
                    <p>{t('Could not load. Check your internet.', 'लोड नहीं हुआ। इंटरनेट देखें।')}</p>
                    <button onClick={load} className="px-4 py-3 rounded-xl bg-white/10 font-bold">{t('Try again', 'फिर कोशिश करें')}</button>
                </div>
            )}
            {!items && !failed && <p className="text-sm text-gray-300">{t('Loading...', 'लोड हो रहा है...')}</p>}
            {items?.length === 0 && (
                <div className="text-center py-6">
                    <p className="text-sm text-gray-300 mb-3">{t('Nothing here yet. Add it above, or scan a pack and tap "Keep at home".', 'अभी कुछ नहीं है। ऊपर जोड़ें, या पैकेट स्कैन करके "घर में रखें" दबाएं।')}</p>
                    <button onClick={() => navigate('/scan')} className="px-5 py-3 rounded-xl bg-white/10 text-white font-bold text-sm">{t('Scan a pack', 'पैकेट स्कैन करें')}</button>
                </div>
            )}

            {items?.length > 0 && (
                <>
                    <ul className="space-y-2">
                        {items.map(item => {
                            const expiry = describeExpiry(item.expiresOn);
                            return (
                                <li key={item.id} className="flex items-center gap-3 bg-[#121212] border border-white/10 rounded-2xl p-3">
                                    {item.barcode && <ProductImage product={item} className="w-12 h-12 rounded-xl object-cover bg-white/5 shrink-0" />}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-white text-base break-words">{item.name}</p>
                                        <label className={`relative inline-block text-sm ${expiry.style}`}>
                                            {expiry.text}{item.expiresOn && ` · ${showDay(item.expiresOn)}`} <span className="underline text-gray-400">{t('Change', 'बदलें')}</span>
                                            <input type="date" aria-label={`${t('Expiry date', 'एक्सपायरी तारीख')}: ${item.name}`} max="2099-12-31" value={item.expiresOn || ''} disabled={busy}
                                                onClick={e => e.currentTarget.showPicker?.()} onChange={e => run(() => api.put(`/api/stock/${item.id}`, { expiresOn: e.target.value || undefined }))}
                                                className="absolute inset-0 w-full h-full opacity-0" />
                                        </label>
                                    </div>
                                    <button onClick={() => run(() => api.delete(`/api/stock/${item.id}`))} disabled={busy} aria-label={`${t('Finished', 'खत्म')}: ${item.name}`}
                                        className="shrink-0 flex items-center gap-1 px-3 py-3 rounded-xl bg-white/10 text-white text-sm font-bold"><Check size={16} />{t('Finished', 'खत्म')}</button>
                                </li>
                            );
                        })}
                    </ul>
                    <Reminders />
                </>
            )}
        </div>
    );
};

export default Stock;
