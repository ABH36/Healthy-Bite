import React, { useState } from 'react';
import { BOX, FIELD, Field, Submit } from './ui';

const EMPTY = { title: '', tip: '', language: 'en' };

// "Did you know?" on the home page. A different card is shown each day.
const Cards = ({ busy, onPublish }) => {
    const [draft, setDraft] = useState(EMPTY);
    const set = (key) => (e) => setDraft({ ...draft, [key]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        if (await onPublish(draft)) setDraft(EMPTY);
    };

    return (
        <form onSubmit={submit} className={`${BOX} max-w-xl mx-auto space-y-4`}>
            <h2 className="text-lg font-bold text-white">New &quot;Did you know?&quot; card</h2>
            <p className="text-sm text-gray-300">Only write facts from a source you trust, and never promise a cure.</p>
            <Field label="Title"><input required maxLength={100} value={draft.title} onChange={set('title')} className={FIELD} /></Field>
            <Field label="Text"><textarea required maxLength={500} rows={4} value={draft.tip} onChange={set('tip')} className={FIELD} /></Field>
            <Field label="Language">
                <select value={draft.language} onChange={set('language')} className={FIELD}><option value="en">English</option><option value="hi">Hindi</option></select>
            </Field>
            <Submit busy={busy}>Publish card</Submit>
        </form>
    );
};

export default Cards;
