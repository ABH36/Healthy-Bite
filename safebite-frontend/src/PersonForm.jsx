import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { AGE_GROUPS, ALLERGENS, DIETS, WATCH, labelOf } from './utils/people';

const Chips = ({ legend, list, selected, onChange, lang }) => (
    <fieldset>
        <legend className="text-sm font-bold text-white mb-2">{legend}</legend>
        <div className="flex flex-wrap gap-2">
            {list.map(([value]) => {
                const on = selected.includes(value);
                return (
                    <button key={value} type="button" aria-pressed={on} onClick={() => onChange(on ? selected.filter(v => v !== value) : [...selected, value])}
                        className={`px-3 py-2.5 rounded-xl text-sm font-bold border flex items-center gap-1.5 ${on ? 'bg-[#1DBF73]/20 text-[#1DBF73] border-[#1DBF73]/50' : 'bg-black/40 text-gray-200 border-white/20'}`}>
                        {on && <Check size={14} />}{labelOf(list, value, lang)}
                    </button>
                );
            })}
        </div>
    </fieldset>
);

const FIELD = 'mt-1 w-full p-3 bg-black border border-white/20 rounded-xl text-white text-base';

// Used for the account owner (isOwner) and for family members
const PersonForm = ({ person, isOwner, lang, consentNeeded, saving, error, onSave, onCancel, onRemove }) => {
    const t = (en, hi) => (lang === 'hi' ? hi : en);
    const [form, setForm] = useState({ name: '', ageGroup: 'adult', dietType: 'No Preference', watch: [], allergens: [], ...person, ...(person?.name === 'User' && { name: '' }) });
    const [consent, setConsent] = useState(false);
    const [guardian, setGuardian] = useState(false);
    const set = (key) => (value) => setForm(old => ({ ...old, [key]: value }));
    const isMinor = !isOwner && form.ageGroup !== 'adult';

    const submit = (e) => {
        e.preventDefault();
        const { name, ageGroup, dietType, watch, allergens } = form;
        onSave({ name, ageGroup, dietType, watch, allergens, ...(consent && { consent }), ...(isMinor && { guardian }) });
    };

    const select = (key, label, list) => (
        <label className="block text-sm font-bold text-white">
            {label}
            <select value={form[key]} onChange={e => set(key)(e.target.value)} className={FIELD}>
                {list.map(([value]) => <option key={value} value={value}>{labelOf(list, value, lang)}</option>)}
            </select>
        </label>
    );
    const tick = (checked, onChange, children) => (
        <label className="flex gap-3 text-sm text-gray-200 p-3 rounded-xl bg-black/40 border border-white/20">
            <input type="checkbox" required checked={checked} onChange={e => onChange(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0 accent-[#1DBF73]" />
            <span>{children}</span>
        </label>
    );

    return (
        <form onSubmit={submit} className="bg-[#121212] p-4 rounded-2xl border border-white/10 space-y-5">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-black text-white">{isOwner ? t('About you', 'आपके बारे में') : person ? person.name : t('Add a person', 'सदस्य जोड़ें')}</h2>
                <button type="button" onClick={onCancel} aria-label={t('Close', 'बंद करें')} className="p-2 text-gray-300"><X size={20} /></button>
            </div>

            <label className="block text-sm font-bold text-white">
                {t('Name', 'नाम')}
                <input required maxLength={60} value={form.name} onChange={e => set('name')(e.target.value)} className={FIELD} />
            </label>
            {!isOwner && select('ageGroup', t('Age', 'उम्र'), AGE_GROUPS)}
            <Chips legend={t('Allergies', 'एलर्जी')} list={ALLERGENS} selected={form.allergens} onChange={set('allergens')} lang={lang} />
            {select('dietType', t('Diet', 'खान-पान'), DIETS)}
            <Chips legend={t('Want to have less of', 'क्या कम खाना है')} list={WATCH} selected={form.watch} onChange={set('watch')} lang={lang} />

            {isMinor && tick(guardian, setGuardian, t('I am the parent or legal guardian of this person, and I agree to save these details.', 'मैं इनका माता-पिता या कानूनी अभिभावक हूं, और यह जानकारी सेव करने के लिए सहमत हूं।'))}
            {consentNeeded && tick(consent, setConsent, (
                <>{t('I am 18 or older. I agree that HealthyBite saves these details to check food for me and my family.', 'मेरी उम्र 18 साल या ज़्यादा है। मैं सहमत हूं कि HealthyBite यह जानकारी मेरे और मेरे परिवार के खाने की जांच के लिए सेव करे।')}{' '}
                    <a href="/privacy-policy" target="_blank" rel="noreferrer" className="underline text-[#1DBF73]">{t('Privacy policy', 'प्राइवेसी पॉलिसी')}</a></>
            ))}

            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <button type="submit" disabled={saving} className="w-full bg-[#1DBF73] text-black py-3.5 rounded-xl font-black text-base disabled:opacity-50">
                {saving ? t('Saving...', 'सेव हो रहा है...') : t('Save', 'सेव करें')}
            </button>
            {onRemove && <button type="button" disabled={saving} onClick={onRemove} className="w-full py-3 text-sm font-bold text-red-300">{t('Remove this person', 'इन्हें हटाएं')}</button>}
        </form>
    );
};

export default PersonForm;
