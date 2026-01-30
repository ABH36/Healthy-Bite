import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Scan, User } from 'lucide-react';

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
        <div className="fixed bottom-6 left-4 right-4 z-50 flex justify-center safe-bottom pointer-events-none transition-opacity duration-300">
            
            {/* 🌑 DARK GLASS DOCK CONTAINER */}
            <div className="pointer-events-auto bg-[#121212]/80 backdrop-blur-2xl border border-white/10 shadow-[0_20px_40px_rgb(0,0,0,0.6)] rounded-[2rem] px-8 py-4 flex items-center justify-between w-full max-w-xs relative transition-all duration-300">
                
                {/* 🏠 LEFT: HOME */}
                <button
                    onClick={() => navTo('/')}
                    className="relative flex flex-col items-center justify-center w-12 h-12 group transition-transform active:scale-90"
                >
                    {/* Active Neon Dot */}
                    <span className={`absolute -top-1 w-1.5 h-1.5 rounded-full bg-[#1DBF73] shadow-[0_0_10px_#1DBF73] transition-all duration-300 ${isActive('/') ? 'opacity-100 scale-100' : 'opacity-0 scale-0'}`}></span>
                    
                    {/* Icon */}
                    <div className={`transition-all duration-300 ${isActive('/') ? 'text-[#1DBF73] -translate-y-1 scale-110 drop-shadow-[0_0_8px_rgba(29,191,115,0.5)]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        <Home size={26} strokeWidth={isActive('/') ? 2.5 : 2} />
                    </div>
                </button>

                {/* 📸 CENTER: SCAN BUTTON (FLOATING NEON) */}
                <div className="absolute left-1/2 -translate-x-1/2 -top-8">
                    <button
                        onClick={() => navTo('/scan')}
                        className="relative group w-16 h-16 rounded-full bg-[#1DBF73] flex items-center justify-center shadow-[0_0_30px_rgba(29,191,115,0.4)] border-[6px] border-[#0A0A0A] transform transition-all duration-300 active:scale-90 hover:scale-105 hover:shadow-[0_0_40px_rgba(29,191,115,0.6)]"
                    >
                        {/* Pulse Ring */}
                        <span className="absolute w-full h-full rounded-full bg-white/30 animate-ping opacity-0 group-hover:opacity-50 duration-1000"></span>
                        
                        <Scan size={28} className="text-black relative z-10 transition-transform duration-500 group-hover:rotate-90" strokeWidth={2.5} />
                    </button>
                </div>

                {/* 👤 RIGHT: PROFILE */}
                <button
                    onClick={() => navTo('/profile')}
                    className="relative flex flex-col items-center justify-center w-12 h-12 group transition-transform active:scale-90"
                >
                    {/* Active Neon Dot */}
                    <span className={`absolute -top-1 w-1.5 h-1.5 rounded-full bg-[#1DBF73] shadow-[0_0_10px_#1DBF73] transition-all duration-300 ${isActive('/profile') ? 'opacity-100 scale-100' : 'opacity-0 scale-0'}`}></span>
                    
                    <div className={`transition-all duration-300 ${isActive('/profile') ? 'text-[#1DBF73] -translate-y-1 scale-110 drop-shadow-[0_0_8px_rgba(29,191,115,0.5)]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        <User size={26} strokeWidth={isActive('/profile') ? 2.5 : 2} />
                    </div>
                </button>

            </div>
        </div>
    );
};

export default BottomNav;