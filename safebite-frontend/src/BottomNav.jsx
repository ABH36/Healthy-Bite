import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Scan, User, Activity } from 'lucide-react';

const BottomNav = () => {
    const navigate = useNavigate();
    const location = useLocation();

    // Haptic Feedback Helper
    const navTo = (path) => {
        if (navigator.vibrate) navigator.vibrate(10);
        navigate(path);
    };

    const isActive = (path) => location.pathname === path;

    // Only hide on Admin Panel
    if (location.pathname === '/admin') return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A0A0A]/90 backdrop-blur-2xl border-t border-white/5 safe-bottom transition-all duration-300">
            {/* FULL WIDTH NAVIGATION CONTAINER */}
            <div className="flex items-center justify-around px-2 py-2 relative">
                
                {/* 🏠 HOME */}
                <button
                    onClick={() => navTo('/')}
                    className="relative flex flex-col items-center justify-center w-14 h-12 group transition-transform active:scale-90"
                >
                    <div className={`flex flex-col items-center transition-all duration-300 ${isActive('/') ? 'text-[#1DBF73]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        <Home size={22} strokeWidth={isActive('/') ? 2.5 : 2} />
                        <span className="text-[9px] font-black uppercase mt-1 tracking-tighter">Home</span>
                    </div>
                </button>

                {/* 📊 DASHBOARD */}
                <button
                    onClick={() => navTo('/dashboard')}
                    className="relative flex flex-col items-center justify-center w-14 h-12 group transition-transform active:scale-90"
                >
                    <div className={`flex flex-col items-center transition-all duration-300 ${isActive('/dashboard') ? 'text-[#1DBF73]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        <Activity size={22} strokeWidth={isActive('/dashboard') ? 2.5 : 2} />
                        <span className="text-[9px] font-black uppercase mt-1 tracking-tighter">Stats</span>
                    </div>
                </button>

                {/* 📸 CENTER: SCAN BUTTON (FLOATING NEON) */}
                {/* 📸 CENTER: SCAN */}
                <button
                    onClick={() => navTo('/scan')}
                    className="relative flex flex-col items-center justify-center w-14 h-12 group transition-transform active:scale-90"
                >
                    <div className={`flex flex-col items-center transition-all duration-300 ${isActive('/scan') ? 'text-[#1DBF73]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        <Scan size={22} strokeWidth={isActive('/scan') ? 2.5 : 2} />
                        <span className="text-[9px] font-black uppercase mt-1 tracking-tighter">Scan</span>
                    </div>
                </button>

                {/* 👤 PROFILE */}
                <button
                    onClick={() => navTo('/profile')}
                    className="relative flex flex-col items-center justify-center w-14 h-12 group transition-transform active:scale-90"
                >
                    <div className={`flex flex-col items-center transition-all duration-300 ${isActive('/profile') ? 'text-[#1DBF73]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        <User size={22} strokeWidth={isActive('/profile') ? 2.5 : 2} />
                        <span className="text-[9px] font-black uppercase mt-1 tracking-tighter">Profile</span>
                    </div>
                </button>

            </div>
        </div>
    );
};

export default BottomNav;