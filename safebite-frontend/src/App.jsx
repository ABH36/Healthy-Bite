import React, { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Scan, Search, Activity, Bell, AlertTriangle, Info, Download, Trash2, Clock, Shield, Flame } from 'lucide-react'; // ✅ Flame Added
import { getDeviceId } from './utils/device';
import { getLanguage, setLanguage } from './utils/lang';

// Import Pages & Components
import Scanner from './Scanner';
import Result from './Result';
import HealthProfile from './HealthProfile';
import PoisonLibrary from './PoisonLibrary';
import AdminPanel from './AdminPanel';
import BottomNav from './BottomNav';
import TopBar from './TopBar';
import SplashScreen from './SplashScreen'; 
import PrivacyPolicy from './PrivacyPolicy'; 
import About from './About'; 

import { requestPermission, onMessageListener } from './firebase';

const haptic = () => { if (navigator.vibrate) navigator.vibrate(15); };

// --- 🏠 HOME COMPONENT ---
const Home = () => {
  const navigate = useNavigate();
  const deviceId = getDeviceId();
  const API_URL = import.meta.env.VITE_API_URL;
  
  const [todayScore, setTodayScore] = useState(0);
  const [streak, setStreak] = useState(0); // ✅ Streak State
  const [currentLang, setCurrentLang] = useState(getLanguage());
  const [alerts, setAlerts] = useState([]);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [history, setHistory] = useState([]);

  // ✅ Splash Screen Logic
  const [loading, setLoading] = useState(() => {
      return !sessionStorage.getItem('hb_splash_shown');
  });

  useEffect(() => {
      if (loading) {
          const timer = setTimeout(() => {
              setLoading(false);
              sessionStorage.setItem('hb_splash_shown', 'true'); 
          }, 2200);
          return () => clearTimeout(timer);
      }
  }, [loading]);

  // Notification Logic... (No changes)
  useEffect(() => {
      const syncToken = async () => {
          const token = await requestPermission();
          if (token) {
              const isSynced = localStorage.getItem("hb_fcm_synced");
              if (!isSynced) {
                  try {
                      await axios.post(`${API_URL}/api/user/fcm`, { deviceId, token });
                      localStorage.setItem("hb_fcm_synced", "true");
                  } catch (e) { console.error("Token Sync Failed", e); }
              }
          }
      };
      syncToken();
      onMessageListener().then(payload => {
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          alert(`🚨 ${payload.notification.title}\n${payload.notification.body}`);
      }).catch(err => console.log('failed: ', err));
  }, [API_URL, deviceId]);

  const toggleLang = () => {
      haptic();
      const newLang = currentLang === 'en' ? 'hi' : 'en';
      setLanguage(newLang);
      setCurrentLang(newLang);
  };

  // PWA Install Logic... (No changes)
  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setDeferredPrompt(prev => prev ? prev : e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    haptic();
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
  };

  const navTo = (path) => { haptic(); navigate(path); };

  // 🔄 Fetch Data (Updated for Streak)
  useEffect(() => {
      const fetchData = async () => {
          const savedHistory = JSON.parse(localStorage.getItem('safebite_history') || '[]');
          setHistory(savedHistory);

          try {
              const userRes = await axios.get(`${API_URL}/api/user/${deviceId}`);
              const data = userRes.data.data;
              
              const today = new Date().toISOString().split('T')[0];
              const log = data.dailyLog.find(l => l.date === today);
              
              setTodayScore(log ? log.totalPoisonScore : 0);
              setStreak(data.currentStreak || 0); // ✅ Set Streak

              const alertRes = await axios.get(`${API_URL}/api/alerts`);
              setAlerts(alertRes.data.data);
          } catch (e) { console.error("Error fetching home data:", e); }
      };
      fetchData();
  }, [API_URL, deviceId]);

  const openHistory = (item) => {
      haptic();
      navigate('/result', { state: { product: item.fullData, barcode: item.barcode } });
  };

  const clearHistory = () => {
      if(confirm(currentLang === 'hi' ? 'इतिहास मिटाएं?' : 'Clear History?')) {
          localStorage.removeItem('safebite_history');
          setHistory([]);
          haptic();
      }
  };

  if (loading) return <SplashScreen />;

  return (
    // 🌑 PREMIUM DARK CONTAINER
    <div className="w-full flex flex-col items-center justify-center p-4 relative pt-28 pb-10 min-h-full">
      <TopBar currentLang={currentLang} toggleLang={toggleLang} />

      {/* 🔔 ALERTS */}
      {alerts.length > 0 && (
          <div className="fixed top-20 left-0 w-full z-30 p-2 space-y-2 pointer-events-none safe-top flex flex-col items-center">
              {alerts.map(alert => (
                  <div key={alert._id} className={`pointer-events-auto w-full max-w-md flex items-start gap-3 p-4 rounded-2xl shadow-2xl border-l-4 animate-slide-down backdrop-blur-xl mx-2 mt-1 ${alert.level === 'emergency' ? 'bg-red-900/80 border-red-500 text-white' : alert.level === 'warning' ? 'bg-yellow-900/60 border-yellow-500 text-yellow-100' : 'bg-blue-900/60 border-blue-500 text-blue-100'}`}>
                      <div className="mt-1 flex-shrink-0">
                          {alert.level === 'emergency' && <AlertTriangle size={20} className="text-red-400" />}
                          {alert.level === 'warning' && <Bell size={20} className="text-yellow-400" />}
                          {alert.level === 'info' && <Info size={20} className="text-blue-400" />}
                      </div>
                      <div>
                          <h4 className="font-bold text-sm uppercase tracking-wide leading-tight">{alert.title}</h4>
                          <p className="text-xs opacity-80 mt-1 leading-snug font-medium">{alert.message}</p>
                      </div>
                  </div>
              ))}
          </div>
      )}

      {/* 🔥 STREAK & SCORE HUD (New Grid Layout) */}
      <div className="w-full max-w-md grid grid-cols-2 gap-3 mb-8">
          
          {/* Daily Poison Score */}
          <div className="bg-white/5 backdrop-blur-xl p-4 rounded-[2rem] shadow-lg border border-white/10 flex flex-col justify-between group hover:bg-white/10 transition-colors">
              <div className="flex justify-between items-start">
                  <div className={`p-2.5 rounded-xl ${todayScore > 50 ? 'bg-red-500/20 text-red-400' : 'bg-brand-green/20 text-brand-green'}`}>
                      <Activity size={20} className={todayScore > 80 ? 'animate-pulse' : ''} />
                  </div>
                  <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase ${todayScore > 100 ? 'bg-red-500 text-black' : 'bg-white/10 text-gray-400'}`}>
                      {todayScore > 100 ? 'FAILED' : 'LIMIT: 100'}
                  </span>
              </div>
              <div className="mt-3">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{currentLang === 'hi' ? 'दैनिक जहर' : "Daily Poison"}</p>
                  <p className={`text-3xl font-black ${todayScore > 100 ? 'text-red-500' : 'text-white'}`}>{todayScore}</p>
              </div>
              {/* Progress Bar */}
              <div className="w-full bg-white/10 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-1000 ${todayScore > 100 ? 'bg-red-500' : 'bg-brand-green'}`} style={{width: `${Math.min(todayScore, 100)}%`}}></div>
              </div>
          </div>

          {/* 🔥 Daily Streak Badge */}
          <div className={`bg-white/5 backdrop-blur-xl p-4 rounded-[2rem] shadow-lg border border-white/10 flex flex-col justify-between group hover:bg-white/10 transition-colors ${streak === 0 ? 'opacity-80' : ''}`}>
              <div className="flex justify-between items-start">
                  <div className={`p-2.5 rounded-xl ${streak > 0 ? 'bg-orange-500/20 text-orange-400' : 'bg-gray-700/30 text-gray-500'}`}>
                      <Flame size={20} className={streak > 0 ? 'animate-bounce-slow' : ''} fill={streak > 0 ? "currentColor" : "none"} />
                  </div>
                  {streak > 0 && (
                      <span className="text-[10px] font-black px-2 py-1 rounded-lg uppercase bg-orange-500/20 text-orange-400 border border-orange-500/20">
                          Active
                      </span>
                  )}
              </div>
              <div className="mt-3">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{currentLang === 'hi' ? 'लगातार' : "Day Streak"}</p>
                  <p className={`text-3xl font-black ${streak > 0 ? 'text-orange-400' : 'text-gray-500'}`}>{streak}</p>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 font-medium">
                  {streak === 0 
                    ? (todayScore > 100 ? "Reset due to high poison!" : "Scan today to start!") 
                    : "Keep it up!"}
              </p>
          </div>

      </div>

      {/* 👋 HERO TEXT */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-black text-white tracking-tighter">
            {currentLang === 'hi' ? 'नमस्ते' : 'Hello'}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-green to-emerald-400">User</span>
        </h1>
        <p className="text-gray-400 mt-2 font-medium text-sm">
            {currentLang === 'hi' ? 'आज आप क्या खा रहे हैं?' : 'What are you eating today?'}
        </p>
      </div>

      {/* 🕒 HISTORY */}
      {history.length > 0 && (
          <div className="w-full max-w-md mb-8 animate-fade-in-up">
              <div className="flex justify-between items-center mb-4 px-2">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                      <Clock size={12} /> Recent Scans
                  </h3>
                  <button onClick={clearHistory} className="text-[10px] text-red-400 hover:text-red-300 font-bold bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors border border-red-500/10">
                      <Trash2 size={10} /> CLEAR
                  </button>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-4 px-1 scrollbar-hide snap-x">
                  {history.map((item, idx) => (
                      <div key={idx} onClick={() => openHistory(item)} className="snap-start flex-shrink-0 w-20 flex flex-col items-center gap-2 cursor-pointer group">
                          <div className={`w-16 h-16 rounded-2xl p-0.5 border-2 shadow-lg transition-all duration-300 group-active:scale-95 group-hover:shadow-xl ${item.status === 'RED' ? 'border-red-500/50 shadow-red-900/20' : item.status === 'GREEN' ? 'border-brand-green/50 shadow-green-900/20' : 'border-yellow-500/50 shadow-yellow-900/20'}`}>
                              <img src={item.image || "https://placehold.co/50"} className="w-full h-full object-cover rounded-[14px] grayscale group-hover:grayscale-0 transition-all" alt="Product" />
                          </div>
                          <p className="text-[10px] font-bold text-gray-400 truncate w-full text-center leading-tight group-hover:text-white transition-colors">
                              {item.name ? item.name.split(' ')[0] : 'Unknown'}
                          </p>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {/* 🔘 ACTION BUTTONS */}
      <div className="w-full max-w-md space-y-4 px-2">
        <button onClick={() => navTo('/scan')} 
                className="w-full bg-gradient-to-br from-[#1DBF73] to-[#108e55] text-white font-bold py-6 px-6 rounded-[2rem] shadow-[0_10px_30px_-10px_rgba(29,191,115,0.4)] border-t border-white/20 flex items-center justify-between group transition-all transform hover:scale-[1.02] active:scale-95 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
          <div className="flex items-center gap-5 relative z-10">
              <div className="bg-black/20 p-3.5 rounded-2xl group-hover:bg-black/30 transition-colors backdrop-blur-sm">
                <Scan size={28} className="text-white" />
              </div>
              <div className="text-left">
                  <p className="text-lg leading-none font-black tracking-tight">{currentLang === 'hi' ? 'स्कैन शुरू करें' : 'Scan Food'}</p>
                  <p className="text-xs text-green-100 font-medium mt-1.5 opacity-90">Check for toxins & allergies</p>
              </div>
          </div>
          <div className="bg-black/20 p-2.5 rounded-full backdrop-blur-sm relative z-10 group-hover:rotate-90 transition-transform duration-500">
            <Scan size={16} />
          </div>
        </button>

        <button onClick={() => navTo('/library')} 
                className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-5 px-6 rounded-[2rem] shadow-lg border border-white/5 flex items-center justify-between group transition-all active:scale-95 backdrop-blur-md">
          <div className="flex items-center gap-5">
              <div className="bg-blue-500/10 p-3.5 rounded-2xl group-hover:bg-blue-500/20 transition-colors border border-blue-500/10">
                <Search size={24} className="text-blue-400" />
              </div>
              <div className="text-left">
                  <p className="text-lg leading-none font-bold tracking-tight">{currentLang === 'hi' ? 'जहर लाइब्रेरी' : 'Poison Library'}</p>
                  <p className="text-xs text-gray-500 font-medium mt-1.5 group-hover:text-gray-400 transition-colors">Reverse search ingredients</p>
              </div>
          </div>
        </button>
      </div>
      
      {/* 📥 PWA INSTALL */}
      {deferredPrompt && (
        <button onClick={handleInstallClick} className="fixed bottom-28 right-5 z-50 bg-[#1DBF73] text-black px-6 py-3.5 rounded-full shadow-[0_0_20px_rgba(29,191,115,0.5)] flex items-center gap-2 animate-bounce font-black border border-white/20 safe-bottom">
          <Download size={20} /> Install App
        </button>
      )}

      {/* FOOTER */}
      <div className="mt-10 flex flex-col items-center gap-4 pb-8">
          <div className="flex items-center gap-6">
              <button onClick={() => navTo('/privacy-policy')} className="flex items-center gap-1.5 text-[10px] font-bold text-gray-500 hover:text-[#1DBF73] transition-colors uppercase tracking-widest group">
                <Shield size={12} className="group-hover:text-[#1DBF73] transition-colors" /> Privacy
              </button>
              <div className="w-1 h-1 bg-gray-700 rounded-full"></div>
              <button onClick={() => navTo('/about')} className="flex items-center gap-1.5 text-[10px] font-bold text-gray-500 hover:text-[#1DBF73] transition-colors uppercase tracking-widest group">
                <Info size={12} className="group-hover:text-[#1DBF73] transition-colors" /> System Arch
              </button>
          </div>
          <p className="text-[10px] font-bold tracking-[0.2em] text-gray-800 uppercase opacity-50">
            HealthyBite v2.0 • Made in India 🇮🇳
          </p>
      </div>

    </div>
  );
};

function App() {
  const location = useLocation();
  const isScanPage = location.pathname === '/scan';

  return (
    <div className="fixed inset-0 bg-[#0A0A0A] text-sans overflow-hidden flex flex-col">
        <div className={`flex-1 w-full overflow-y-auto overflow-x-hidden ${isScanPage ? '' : 'pb-36'}`}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/scan" element={<Scanner />} />
              <Route path="/result" element={<Result />} />
              <Route path="/profile" element={<HealthProfile />} />
              <Route path="/library" element={<PoisonLibrary />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/about" element={<About />} /> 
            </Routes>
        </div>
        {!isScanPage && <BottomNav />}
    </div>
  );
}

export default App;