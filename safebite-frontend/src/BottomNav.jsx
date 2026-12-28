import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Activity, House, LayoutGrid, ScanLine, Users } from 'lucide-react';
import { t } from './utils/lang';

const LINKS = [
    ['/', LayoutGrid, t('Start', 'शुरू')],
    ['/stock', House, t('At home', 'घर में')],
    ['/scan', ScanLine, t('Scan', 'स्कैन')],
    ['/dashboard', Activity, t('My week', 'मेरा हफ़्ता')],
    ['/profile', Users, t('Family', 'परिवार')]
];

const BottomNav = () => {
    if (useLocation().pathname === '/admin') return null;
    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A0A0A] border-t border-white/10 safe-bottom">
            <div className="flex max-w-md mx-auto">
                {LINKS.map(([path, icon, label]) => (
                    <NavLink key={path} to={path} end className={({ isActive }) => `flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-bold ${isActive ? 'text-[#1DBF73]' : 'text-gray-400'}`}>
                        {React.createElement(icon, { size: 22 })}{label}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
};

export default BottomNav;
