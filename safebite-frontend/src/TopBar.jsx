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
        <div className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4 safe-top pointer-events-none">
            
            {/* DARK GLASS BAR CONTAINER */}
            <div className="pointer-events-auto w-full max-w-md bg-black/30 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl flex items-center justify-between p-3 transition-all duration-300 relative">
                
                {/* LEFT: BRANDING */}
                <div className="flex items-center gap-3 group cursor-pointer" onClick={() => navigate('/')}>
                    <img 
                        src="/logo.png" 
                        alt="Logo" 
                        className="w-10 h-10 object-contain drop-shadow-lg transition-transform duration-700 group-hover:rotate-[360deg]" 
                    />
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
                    
                    {/* 🔔 BELL ICON (Toggle Logic) */}
                    <button 
                        onClick={toggleNotifications}
                        className={`relative p-2 rounded-xl transition-all active:scale-95 border border-white/5 ${showNotifications ? 'bg-white text-black' : 'bg-white/5 hover:bg-white/10 text-gray-200'}`}
                    >
                        <Bell size={20} />
                        {/* Red Dot (Sirf tab dikhega jab unread ho) */}
                        {hasUnread && (
                            <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>
                        )}
                    </button>

                    {/* Language Toggle */}
                    <button 
                        onClick={toggleLang}
                        className="bg-white/5 hover:bg-white/10 text-gray-200 p-2 rounded-xl transition-all active:scale-95 flex items-center gap-1 border border-white/5"
                    >
                        <Languages size={20} />
                        <span className="text-xs font-bold">{currentLang === 'en' ? 'EN' : 'HI'}</span>
                    </button>

                    {/* Profile Button */}
                    <button 
                        onClick={() => navigate('/profile')}
                        className="bg-gradient-to-br from-[#1DBF73] to-[#059669] hover:from-[#15a362] hover:to-[#047857] text-white p-2 rounded-xl shadow-[0_0_15px_rgba(29,191,115,0.3)] transition-all active:scale-95 hover:-translate-y-0.5 border border-white/10"
                    >
                        <UserCircle size={22} />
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