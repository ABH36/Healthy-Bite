import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCircle, Languages, Bell } from 'lucide-react'; // ✅ Added Bell Icon

const TopBar = ({ currentLang, toggleLang }) => {
    const navigate = useNavigate();

    return (
        // ✅ FIX: Added 'safe-top' class to prevent overlap with iPhone Notch/Status Bar
        <div className="fixed top-0 left-0 right-0 z-40 flex justify-center px-4 pt-4 safe-top pointer-events-none">
            
            {/* DARK GLASS BAR CONTAINER */}
            <div className="pointer-events-auto w-full max-w-md bg-black/30 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl flex items-center justify-between p-3 transition-all duration-300 hover:bg-black/40">
                
                {/* LEFT: BRANDING */}
                <div className="flex items-center gap-3 group cursor-pointer" onClick={() => navigate('/')}>
                    <div className="bg-white/5 border border-white/5 p-2 rounded-xl shadow-lg transform transition-transform duration-700 group-hover:rotate-[360deg] group-hover:bg-brand-green/10">
                        {/* ✅ UPDATED: Replaced Icon with Custom Logo */}
                        <img 
                            src="/logo.png" 
                            alt="Logo" 
                            className="w-5 h-5 object-contain" 
                        />
                    </div>
                    <div>
                        <h1 className="text-lg font-black text-white tracking-tight leading-none">
                            Healthy<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1DBF73] to-[#059669]">Bite</span>
                        </h1>
                        <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase opacity-80">
                            Food Guardian
                        </p>
                    </div>
                </div>

                {/* RIGHT: CONTROLS */}
                <div className="flex items-center gap-2">
                    
                    {/* ✅ NEW: Notification Bell with Red Dot */}
                    <button 
                        onClick={() => navigate('/alerts')} // Alerts page par le jayega
                        className="relative bg-white/5 hover:bg-white/10 text-gray-200 p-2 rounded-xl transition-all active:scale-95 border border-white/5"
                    >
                        <Bell size={18} />
                        {/* Red Dot (Pulse Animation) */}
                        <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>
                    </button>

                    {/* Language Toggle */}
                    <button 
                        onClick={toggleLang}
                        className="bg-white/5 hover:bg-white/10 text-gray-200 p-2 rounded-xl transition-all active:scale-95 flex items-center gap-1 border border-white/5"
                    >
                        <Languages size={18} />
                        <span className="text-xs font-bold">{currentLang === 'en' ? 'EN' : 'HI'}</span>
                    </button>

                    {/* Profile Button - Glowing Gradient */}
                    <button 
                        onClick={() => navigate('/profile')}
                        className="bg-gradient-to-br from-[#1DBF73] to-[#059669] hover:from-[#15a362] hover:to-[#047857] text-white p-2 rounded-xl shadow-[0_0_15px_rgba(29,191,115,0.3)] transition-all active:scale-95 hover:-translate-y-0.5 border border-white/10"
                    >
                        <UserCircle size={20} />
                    </button>
                </div>

            </div>
        </div>
    );
};

export default TopBar;