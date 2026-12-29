import React from 'react';

export const FIELD = 'mt-1 w-full bg-black border border-white/20 rounded-xl p-3 text-white text-base font-normal';
export const BOX = 'bg-card border border-white/10 rounded-2xl p-5';

export const Field = ({ label, children }) => <label className="block text-sm font-bold text-gray-200">{label}{children}</label>;

export const Submit = ({ busy, children }) => (
    <button type="submit" disabled={busy} className="w-full bg-brand text-black font-bold py-3 rounded-xl disabled:opacity-50">{busy ? 'Please wait...' : children}</button>
);

export const Small = ({ danger, ...props }) => (
    <button type="button" {...props} className={`px-4 py-2 rounded-xl text-sm font-bold border disabled:opacity-50 ${danger ? 'text-red-300 border-red-500/40' : 'text-green-300 border-green-500/40'}`} />
);
