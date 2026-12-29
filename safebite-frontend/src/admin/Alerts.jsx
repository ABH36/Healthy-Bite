import React, { useState } from 'react';
import { BOX, FIELD, Field, Small, Submit } from './ui';

const EMPTY = { title: '', message: '', level: 'info', expiryHours: 24 };

const Alerts = ({ alerts, busy, onPublish, onDelete }) => {
    const [draft, setDraft] = useState(EMPTY);
    const set = (key) => (e) => setDraft({ ...draft, [key]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        if (!confirm('This goes to every user, also as a notification. Publish it?')) return;
        if (await onPublish({ ...draft, expiryHours: Number(draft.expiryHours) })) setDraft(EMPTY);
    };

    return (
        <div className="max-w-xl mx-auto space-y-6">
            <form onSubmit={submit} className={`${BOX} space-y-4`}>
                <h2 className="text-lg font-bold text-white">Alert for everyone</h2>
                <Field label="Title"><input required maxLength={100} value={draft.title} onChange={set('title')} className={FIELD} /></Field>
                <Field label="Message"><textarea required maxLength={500} rows={4} value={draft.message} onChange={set('message')} className={FIELD} /></Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Kind">
                        <select value={draft.level} onChange={set('level')} className={FIELD}>
                            <option value="info">Information</option><option value="warning">Warning</option><option value="emergency">Emergency</option>
                        </select>
                    </Field>
                    <Field label="Visible for">
                        <select value={draft.expiryHours} onChange={set('expiryHours')} className={FIELD}>
                            {[6, 24, 48].map(hours => <option key={hours} value={hours}>{hours} hours</option>)}
                        </select>
                    </Field>
                </div>
                <Submit busy={busy}>Publish alert</Submit>
            </form>

            <section className="space-y-3">
                <h2 className="text-lg font-bold text-white">All alerts</h2>
                {alerts.length === 0 && <p className="text-gray-300">No alerts yet.</p>}
                {alerts.map(alert => (
                    <article key={alert._id} className={`${BOX} flex items-center justify-between gap-3`}>
                        <div><h3 className="font-bold text-white">{alert.title}</h3><p className="text-sm text-gray-400">{alert.level}, until {new Date(alert.expiresAt).toLocaleString('en-IN')}</p></div>
                        <Small danger disabled={busy} onClick={() => onDelete(alert._id)}>Delete</Small>
                    </article>
                ))}
            </section>
        </div>
    );
};

export default Alerts;
