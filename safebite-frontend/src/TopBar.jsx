import React from 'react';
import { Languages } from 'lucide-react';
import { t, toggleLanguage } from './utils/lang';

const TopBar = () => (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#0A0A0A]/95 border-b border-white/5 safe-top">
        <div className="flex items-center justify-between px-4 py-3 max-w-md mx-auto">
            <div className="flex items-center gap-2">
                <img src="/pwa-192x192.png" alt="" className="w-9 h-9 object-contain" />
                <p className="text-lg font-black text-white">Healthy<span className="text-[#1DBF73]">Bite</span></p>
            </div>
            <button onClick={toggleLanguage} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/20 text-sm font-bold text-white">
                <Languages size={16} />{t('हिंदी', 'English')}
            </button>
        </div>
    </header>
);

export default TopBar;
