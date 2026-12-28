import React, { useState } from 'react';
import { Check, House } from 'lucide-react';
import api from './utils/api';
import { t } from './utils/lang';
import { today } from './utils/days';

// On the result page: puts the scanned pack on the list of things at home
const KeepAtHome = ({ product }) => {
    const [state, setState] = useState('closed');
    const [expiresOn, setExpiresOn] = useState('');

    const save = async (e) => {
        e.preventDefault();
        setState('saving');
        try {
            const { barcode, name, image } = product;
            await api.post('/api/stock', { barcode, name: name.slice(0, 200), image: image?.startsWith('https://') ? image : undefined, expiresOn: expiresOn || undefined });
            setState('saved');
        } catch { setState('failed'); }
    };

    if (state === 'saved') return <p role="status" className="flex items-center justify-center gap-2 py-3 text-sm font-bold text-[#1DBF73]"><Check size={18} />{t('On your home list', 'घर की सूची में जुड़ गया')}</p>;
    if (state === 'closed') {
        return (
            <button onClick={() => setState('open')} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-white/5 text-white border border-white/20">
                <House size={18} />{t('Keep at home', 'घर में रखें')}
            </button>
        );
    }
    return (
        <form onSubmit={save} className="bg-[#121212] border border-white/10 rounded-2xl p-4 space-y-3">
            <label className="block text-sm font-bold text-white">{t('Expiry date on the pack (optional)', 'पैकेट पर एक्सपायरी तारीख (ज़रूरी नहीं)')}
                <input type="date" min={today()} max="2099-12-31" value={expiresOn} onChange={e => setExpiresOn(e.target.value)} className="mt-1 w-full bg-black border border-white/20 rounded-xl p-3 text-white text-base font-normal [color-scheme:dark]" />
            </label>
            {state === 'failed' && <p role="alert" className="text-sm text-red-300">{t('Not saved. Please try again.', 'सेव नहीं हुआ। फिर कोशिश करें।')}</p>}
            <button type="submit" disabled={state === 'saving'} className="w-full bg-[#1DBF73] text-black font-black py-3 rounded-xl disabled:opacity-50">{t('Save', 'सेव करें')}</button>
        </form>
    );
};

export default KeepAtHome;
