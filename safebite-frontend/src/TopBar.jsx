import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // ✅ API call ke liye
import { UserCircle, Languages, Bell, X, AlertTriangle, CheckCircle } from 'lucide-react';

const TopBar = ({ currentLang, toggleLang }) => {
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL; // Backend URL

    // ✅ State for Notifications
    const [showNotifications, setShowNotifications] = useState(false);
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasUnread, setHasUnread] = useState(false);

    // 1. Fetch Alerts on Load
    useEffect(() => {
        const fetchAlerts = async () => {
            try {
                // Agar aapke paas API endpoint hai to use karein, warna empty array
                const res = await axios.get(`${API_URL}/api/alerts`);
                if (res.data.data && res.data.data.length > 0) {
                    setAlerts(res.data.data);
                    setHasUnread(true);
                }
            } catch (error) {
                console.log("Alert fetch failed, showing empty state");
                setAlerts([]); // Fail hone par empty list
            }
        };
        fetchAlerts();
    }, [API_URL]);

    // 2. Handle Bell Click
    const toggleNotifications = () => {
        setShowNotifications(!showNotifications);
        if (!showNotifications) {
            setHasUnread(false); // Kholne par red dot hata do
        }
    };

    return (
        <div className="fixed top-0 left-0 right-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-2xl border-b border-white/5 safe-top">
            {/* FULL WIDTH HEADER CONTAINER */}
            <div className="flex items-center justify-between px-5 py-3.5 transition-all duration-300 relative">
                
                {/* LEFT: BRANDING */}
                <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => navigate('/')}>
                    <img 
                        src="/logo.png" 
                        alt="Logo" 
                        className="w-9 h-9 object-contain drop-shadow-lg" 
                    />
                    <div>
                        <h1 className="text-base font-black text-white tracking-tighter leading-none">
                            Healthy<span className="text-brand-green">Bite</span>
                        </h1>
                        <p className="text-[8px] text-gray-500 font-bold uppercase tracking-widest opacity-80">
                            Food Guardian
                        </p>
                    </div>
                </div>

                {/* RIGHT: CONTROLS */}
                <div className="flex items-center gap-3">
                    
                    {/* 🔔 NOTIFICATION BELL */}
                    <button 
                        onClick={toggleNotifications}
                        className={`relative p-2 rounded-full transition-all active:scale-90 ${showNotifications ? 'bg-brand-green text-black' : 'text-gray-400 hover:text-white'}`}
                    >
                        <Bell size={20} fill={showNotifications ? "currentColor" : "none"} strokeWidth={2} />
                        {hasUnread && (
                            <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full border-2 border-[#0A0A0A]"></span>
                        )}
                    </button>

                    {/* Language Toggle (Modern Minimal) */}
                    <button 
                        onClick={toggleLang}
                        className="text-gray-400 hover:text-white px-2.5 py-1 rounded-lg border border-white/5 bg-white/5 text-[10px] font-black uppercase flex items-center gap-1.5 active:scale-95 transition-all"
                    >
                        <Languages size={14} />
                        {currentLang === 'en' ? 'EN' : 'HI'}
                    </button>

                    {/* Profile Icon (Native Look) */}
                    <button 
                        onClick={() => navigate('/profile')}
                        className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-gray-300 hover:text-white hover:bg-white/20 transition-all active:scale-90 border border-white/10 overflow-hidden"
                    >
                        <UserCircle size={20} strokeWidth={2} />
                    </button>
                </div>

                {/* 👇 NOTIFICATION DROPDOWN (Popup) 👇 */}
                {showNotifications && (
                    <div className="absolute top-full right-0 mt-3 w-80 bg-[#121212] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up z-50">
                        {/* Header */}
                        <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                            <h3 className="font-bold text-white text-sm tracking-wide">Notifications</h3>
                            <button onClick={() => setShowNotifications(false)}>
                                <X size={16} className="text-gray-400 hover:text-white" />
                            </button>
                        </div>

                        {/* List */}
                        <div className="max-h-64 overflow-y-auto custom-scrollbar">
                            {loading ? (
                                <div className="p-6 text-center text-gray-500 text-xs">Loading updates...</div>
                            ) : alerts.length > 0 ? (
                                alerts.map((alert, idx) => (
                                    <div key={idx} className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors flex gap-3">
                                        <div className={`mt-1 shrink-0 ${alert.type === 'CRITICAL' ? 'text-red-500' : 'text-[#1DBF73]'}`}>
                                            {alert.type === 'CRITICAL' ? <AlertTriangle size={18} /> : <CheckCircle size={18} />}
                                        </div>
                                        <div>
                                            <h4 className={`font-bold text-sm ${alert.type === 'CRITICAL' ? 'text-red-400' : 'text-white'}`}>
                                                {alert.title}
                                            </h4>
                                            <p className="text-gray-400 text-xs mt-1 leading-snug">
                                                {alert.message}
                                            </p>
                                            <span className="text-[10px] text-gray-600 mt-2 block font-medium">
                                                {new Date(alert.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                // EMPTY STATE
                                <div className="p-8 text-center flex flex-col items-center">
                                    <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3">
                                        <Bell size={20} className="text-gray-600" />
                                    </div>
                                    <p className="text-gray-400 text-sm font-medium">No new alerts</p>
                                    <p className="text-gray-600 text-xs mt-1">You are all caught up!</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default TopBar;