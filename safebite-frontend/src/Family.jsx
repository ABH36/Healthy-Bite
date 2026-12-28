import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react';
import api from './utils/api';
import { getLanguage } from './utils/lang';
import { clearSavedVerdicts } from './utils/device';
import { AGE_GROUPS, ALLERGENS, DIETS, WATCH, labelOf } from './utils/people';
import PersonForm from './PersonForm';
import Account from './Account';

const MAX_FAMILY = 9;

const Family = () => {
    const navigate = useNavigate();
    const lang = getLanguage();
    const t = (en, hi) => (lang === 'hi' ? hi : en);
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState(false);
    const [editing, setEditing] = useState(null); // 'me', 'new' or a person's id
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [taps, setTaps] = useState(0);

    const load = useCallback(async () => {
        setFailed(false);
        try { setData((await api.get('/api/user/me')).data.data); }
        catch { setFailed(true); }
    }, []);
    useEffect(() => { load(); }, [load]);

    const change = async (request) => {
        setSaving(true);
        setError('');
        try {
            const res = await request();
            clearSavedVerdicts(); // they were for the old needs
            setData(res.data.data);
            setEditing(null);
        } catch { setError(t('Not saved. Check your internet and try again.', 'सेव नहीं हुआ। इंटरनेट देखें और फिर कोशिश करें।')); }
        finally { setSaving(false); }
    };

    const save = (id) => (person) => change(() => (
        id === 'me' ? api.put('/api/user/update', person)
            : id === 'new' ? api.post('/api/user/family', person)
                : api.put(`/api/user/family/${id}`, person)));

    const remove = (person) => () => {
        if (confirm(t(`Remove ${person.name}?`, `${person.name} को हटाएं?`))) change(() => api.delete(`/api/user/family/${person.id}`));
    };

    const open = (id) => { setError(''); setEditing(id); };

    // Admin login: tap the title five times
    const onTitleTap = () => { if (taps + 1 >= 5) navigate('/admin'); else setTaps(taps + 1); };

    const summary = (p) => [
        p.allergens.length > 0 && `${t('Allergies', 'एलर्जी')}: ${p.allergens.map(v => labelOf(ALLERGENS, v, lang)).join(', ')}`,
        p.dietType !== 'No Preference' && labelOf(DIETS, p.dietType, lang),
        p.watch.length > 0 && `${t('Less', 'कम')}: ${p.watch.map(v => labelOf(WATCH, v, lang)).join(', ')}`
    ].filter(Boolean).join(' · ') || t('Nothing added yet', 'अभी कुछ नहीं जोड़ा');

    const people = data ? [{ ...data.me, isOwner: true }, ...data.family] : [];
    const form = (person, isOwner) => (
        <PersonForm key={person?.id || 'new'} person={person} isOwner={isOwner} lang={lang} consentNeeded={data.consentNeeded} saving={saving} error={error}
            onSave={save(person?.id || 'new')} onCancel={() => setEditing(null)} onRemove={person && !isOwner ? remove(person) : undefined} />
    );

    return (
        <div className="min-h-full bg-[#0A0A0A] p-3 pb-10 max-w-md mx-auto">
            <div className="flex items-center gap-2 mb-2">
                <button onClick={() => navigate('/')} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                <h1 onClick={onTitleTap} className="text-lg font-black text-white select-none">{t('My family', 'मेरा परिवार')}</h1>
            </div>

            {failed && (
                <div role="alert" className="text-sm text-gray-200 p-4 space-y-3">
                    <p>{t('Could not load. Check your internet.', 'लोड नहीं हुआ। इंटरनेट देखें।')}</p>
                    <button onClick={load} className="px-4 py-3 rounded-xl bg-white/10 font-bold">{t('Try again', 'फिर कोशिश करें')}</button>
                </div>
            )}
            {!failed && !data && <p className="text-sm text-gray-300 p-4">{t('Loading...', 'लोड हो रहा है...')}</p>}

            {data && !failed && (
                <div className="space-y-3">
                    <p className="text-sm text-gray-300 px-1">{t('One scan checks the food for everyone here.', 'एक स्कैन यहां सबके लिए खाने की जांच करता है।')}</p>
                    {people.map(p => (editing === p.id ? form(p, p.isOwner) : (
                        <button key={p.id} onClick={() => open(p.id)} className="w-full flex items-center gap-3 bg-[#121212] p-4 rounded-2xl border border-white/10 text-left">
                            <span className="flex-1 min-w-0">
                                <span className="block text-base font-bold text-white">
                                    {p.isOwner ? (p.name === 'User' ? t('You', 'आप') : `${p.name} (${t('you', 'आप')})`) : p.name}
                                    {!p.isOwner && p.ageGroup && p.ageGroup !== 'adult' && <span className="font-normal text-sm text-gray-400"> · {labelOf(AGE_GROUPS, p.ageGroup, lang)}</span>}
                                </span>
                                <span className="block text-sm text-gray-300">{summary(p)}</span>
                            </span>
                            <ChevronRight size={20} className="text-gray-400" />
                        </button>
                    )))}
                    {editing === 'new' ? form(null, false) : data.family.length < MAX_FAMILY && (
                        <button onClick={() => open('new')} className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl border border-dashed border-white/30 text-white font-bold">
                            <Plus size={18} /> {t('Add a family member', 'परिवार का सदस्य जोड़ें')}
                        </button>
                    )}
                    <Account signedIn={data.signedIn} lang={lang} onChange={load} />
                </div>
            )}
        </div>
    );
};

export default Family;
