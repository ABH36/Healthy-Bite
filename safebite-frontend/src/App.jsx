import React, { useEffect, useState, Suspense, lazy } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Scan, Search, Activity, Bell, AlertTriangle, Info, Download, Trash2, Clock, Shield, Flame, X, ArrowRight } from 'lucide-react';
import { getDeviceId } from './utils/device';
import { getLanguage, setLanguage } from './utils/lang';

// Import Static Components
import BottomNav from './BottomNav';
import TopBar from './TopBar';
import SplashScreen from './SplashScreen'; 

// ✅ Lazy Load Heavy Pages (Code Splitting)
const Scanner = lazy(() => import('./Scanner'));
const Result = lazy(() => import('./Result'));
const HealthProfile = lazy(() => import('./HealthProfile'));
const PoisonLibrary = lazy(() => import('./PoisonLibrary'));
const AdminPanel = lazy(() => import('./AdminPanel'));
const PrivacyPolicy = lazy(() => import('./PrivacyPolicy')); 
const About = lazy(() => import('./About')); 
const Compare = lazy(() => import('./Compare')); 
const Dashboard = lazy(() => import('./Dashboard')); 

import { requestPermission, onMessageListener } from './firebase';

const haptic = () => { if (navigator.vibrate) navigator.vibrate(15); };

// --- 🏠 HOME COMPONENT ---
const Home = () => {
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL;
  
  const [todayScore, setTodayScore] = useState(0);
  const [streak, setStreak] = useState(0); 
  const [lang, setLang] = useState(localStorage.getItem('safebite_lang') || getLanguage() || 'en');
  const [deviceId, setDeviceId] = useState(getDeviceId());
  const [alerts, setAlerts] = useState([]);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [history, setHistory] = useState([]);
  const [compareItem, setCompareItem] = useState(localStorage.getItem('safebite_compare_item'));
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [userName, setUserName] = useState('User');
  const [dailyCard, setDailyCard] = useState(null);

  // ✅ Splash Screen Logic
  const [loading, setLoading] = useState(() => {
      return !sessionStorage.getItem('hb_splash_shown');
  });

  // 💡 FETCH DAILY CARD (ADMIN CONTENT)
  useEffect(() => {
      const fetchCard = async () => {
          try {
              const res = await axios.get(`${API_URL}/api/content/daily-card?lang=${lang}`);
              if (res.data.success) setDailyCard(res.data.data);
          } catch (e) { console.error("Card sync fail"); }
      };
      fetchCard();
  }, [API_URL, lang]);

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
      if (!deviceId) return;
      const syncToken = async () => {
          try {
              // ✅ Check if service workers are supported
              if (!('serviceWorker' in navigator)) return;
              
              const token = await requestPermission();
              if (token) {
                  const isSynced = localStorage.getItem("hb_fcm_synced");
                  if (!isSynced) {
                      await axios.post(`${API_URL}/api/user/fcm`, { deviceId, token });
                      localStorage.setItem("hb_fcm_synced", "true");
                  }
              }
          } catch (e) { 
              if (e.name === 'AbortError') {
                  console.warn("🔔 Notification Sync: Service worker not yet active. Retrying later.");
              } else {
                  console.error("Token Sync Failed", e); 
              }
          }
      };
      syncToken();
      onMessageListener().then(payload => {
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          alert(`🚨 ${payload.notification.title}\n${payload.notification.body}`);
      }).catch(err => console.log('failed: ', err));

      // ✅ Fetch User Name
      const fetchProfile = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/user/${deviceId}`);
            if (res.data?.data?.name) {
                setUserName(res.data.data.name);
            }
        } catch (e) { console.warn("Profile fetch failed"); }
      };
      fetchProfile();
  }, [API_URL, deviceId]);

  const toggleLang = () => {
      haptic();
      const newLang = lang === 'en' ? 'hi' : 'en';
      setLang(newLang);
      localStorage.setItem('safebite_lang', newLang);
      setLanguage(newLang);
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

  // ✅ Time-based Greeting Logic
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return lang === 'hi' ? 'शुभ प्रभात' : 'Good Morning';
    if (hour >= 12 && hour < 17) return lang === 'hi' ? 'शुभ दोपहर' : 'Good Afternoon';
    if (hour >= 17 && hour < 21) return lang === 'hi' ? 'शुभ संध्या' : 'Good Evening';
    return lang === 'hi' ? 'शुभ रात्रि' : 'Good Night';
  };

  const navTo = (path) => { haptic(); navigate(path); };

  // 📡 Offline Detection
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 🔄 Fetch Data (Updated for Streak)
  useEffect(() => {
      const fetchData = async () => {
          const savedHistory = JSON.parse(localStorage.getItem('safebite_history') || '[]');
          setHistory(savedHistory);
          setCompareItem(localStorage.getItem('safebite_compare_item'));

          try {
              const userRes = await axios.get(`${API_URL}/api/user/${deviceId}`);
              const data = userRes.data.data;
              
              const today = new Date().toISOString().split('T')[0];
              const log = data?.dailyLog?.find(l => l.date === today);
              
              setTodayScore(log ? log.totalPoisonScore : 0);
              setStreak(data?.currentStreak || 0); // ✅ Set Streak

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
      if(confirm(lang === 'hi' ? 'इतिहास मिटाएं?' : 'Clear History?')) {
          localStorage.removeItem('safebite_history');
          setHistory([]);
          haptic();
      }
  };

  if (loading) return <SplashScreen />;

  return (
    // 🌑 HYPER COMPACT DARK CONTAINER
    <div className="w-full flex flex-col items-center justify-center p-2 relative pt-16 pb-2 min-h-full">
      <TopBar currentLang={lang} toggleLang={toggleLang} />

      {/* 📡 OFFLINE INDICATOR */}
      {isOffline && (
        <div className="fixed top-20 left-0 w-full z-40 px-4 pointer-events-none">
          <div className="bg-yellow-500/10 backdrop-blur-md border border-yellow-500/20 text-yellow-500 text-[10px] font-bold uppercase tracking-widest py-1.5 px-4 rounded-full w-fit mx-auto flex items-center gap-2 shadow-xl">
             <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" />
             Offline Mode Active
          </div>
        </div>
      )}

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

      {/* 🔥 STREAK & SCORE HUD (Hyper Compact Grid) */}
      <div className="w-full max-w-md grid grid-cols-2 gap-1.5 mb-2">
          
          {/* Daily Poison Score (Hyper Compact) */}
          <div className="bg-white/5 backdrop-blur-xl p-2 rounded-xl shadow-lg border border-white/5 flex flex-col justify-between group hover:bg-white/10 transition-colors">
              <div className="flex justify-between items-start">
                  <div className={`p-1.5 rounded-lg ${todayScore > 50 ? 'bg-red-500/20 text-red-400' : 'bg-brand-green/20 text-brand-green'}`}>
                      <Activity size={14} className={todayScore > 80 ? 'animate-pulse' : ''} />
                  </div>
                  <span className={`text-[7px] font-black px-1 py-0.5 rounded-sm uppercase ${todayScore > 100 ? 'bg-red-500 text-black' : 'bg-white/10 text-gray-500'}`}>
                      {todayScore > 100 ? 'FAIL' : 'LIM: 100'}
                  </span>
              </div>
              <div className="mt-1">
                  <p className="text-[8px] text-gray-500 font-bold uppercase tracking-widest">{lang === 'hi' ? 'दैनिक जहर' : "Daily Poison"}</p>
                  <p className={`text-xl font-black ${todayScore > 100 ? 'text-red-500' : 'text-white'}`}>{todayScore}</p>
              </div>
          </div>

          {/* 🔥 Daily Streak Badge (Hyper Compact) */}
          <div className={`bg-white/5 backdrop-blur-xl p-2 rounded-xl shadow-lg border border-white/5 flex flex-col justify-between group hover:bg-white/10 transition-colors ${streak === 0 ? 'opacity-80' : ''}`}>
              <div className="flex justify-between items-start">
                  <div className={`p-1.5 rounded-lg ${streak > 0 ? 'bg-orange-500/20 text-orange-400' : 'bg-gray-700/30 text-gray-500'}`}>
                      <Flame size={14} fill={streak > 0 ? "currentColor" : "none"} />
                  </div>
                  {streak > 0 && (
                      <span className="text-[7px] font-black px-1 py-0.5 rounded-sm uppercase bg-orange-500/20 text-orange-400">
                          Active
                      </span>
                  )}
              </div>
              <div className="mt-1">
                  <p className="text-[8px] text-gray-500 font-bold uppercase tracking-widest">{lang === 'hi' ? 'लगातार' : "Streak"}</p>
                  <p className={`text-xl font-black ${streak > 0 ? 'text-orange-400' : 'text-gray-500'}`}>{streak}</p>
              </div>
          </div>

      </div>

      <div className="text-center mb-2">
        <h1 className="text-xl font-black text-white tracking-tighter">
            {getGreeting()}, <span className="text-brand-green">Healthy {userName}</span>
        </h1>
      </div>

      {/* 🕒 HISTORY (Hyper Compact) */}
      {history.length > 0 && (
          <div className="w-full max-w-md mb-3 animate-fade-in-up">
              <div className="flex justify-between items-center mb-1.5 px-1">
                  <h3 className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">Recent</h3>
                  <button onClick={clearHistory} className="text-[8px] text-red-500/50 font-bold">Clear</button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 px-1 scrollbar-hide snap-x">
                  {history.map((item, idx) => (
                      <div key={idx} onClick={() => openHistory(item)} className="snap-start flex-shrink-0 w-16 flex flex-col items-center gap-1.5 cursor-pointer group">
                          <div className={`w-14 h-14 rounded-xl p-0.5 border-2 shadow-md transition-all duration-300 group-active:scale-95 group-hover:shadow-lg ${item.status === 'RED' ? 'border-red-500/50 shadow-red-900/10' : item.status === 'GREEN' ? 'border-brand-green/50 shadow-green-900/10' : 'border-yellow-500/50 shadow-yellow-900/10'}`}>
                              <img 
                                 src={item.image || "/product_placeholder.png"} 
                                 className="w-full h-full object-cover rounded-[10px] grayscale group-hover:grayscale-0 transition-all" 
                                 alt="Product" 
                                 onError={(e) => { e.target.src = "/product_placeholder.png"; }}
                               />
                          </div>
                          <p className="text-[9px] font-bold text-gray-500 truncate w-full text-center leading-tight group-hover:text-white transition-colors">
                              {item.name ? item.name.split(' ')[0] : 'Unknown'}
                          </p>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {/* 🔘 ACTION BUTTONS (Hyper Compact) */}
      <div className="w-full max-w-md space-y-1.5 px-1">
        <button onClick={() => navTo('/scan')} 
                className="w-full bg-brand-green text-black font-black py-3 px-4 rounded-xl shadow-lg flex items-center justify-between active:scale-95 transition-all">
          <div className="flex items-center gap-3">
              <Scan size={18} />
              <span className="text-sm tracking-tight">{lang === 'hi' ? 'स्कैन करें' : 'Scan Food'}</span>
          </div>
          <ArrowRight size={14} />
        </button>

        <button onClick={() => navTo('/library')} 
                className="w-full bg-white/5 text-white font-bold py-2.5 px-4 rounded-xl border border-white/5 flex items-center justify-between active:scale-95 transition-all">
          <div className="flex items-center gap-3">
              <Search size={16} className="text-gray-400" />
              <span className="text-xs tracking-tight text-gray-300">{lang === 'hi' ? 'लाइब्रेरी' : 'Poison Library'}</span>
          </div>
          <ArrowRight size={12} className="text-gray-600" />
        </button>
      </div>
      
      {/* ⚖️ FLOATING COMPARE INDICATOR */}
      {compareItem && (
        <div className="fixed bottom-32 left-5 z-50 animate-bounce-slow">
            <div className="bg-indigo-600 text-white pl-4 pr-2 py-2 rounded-full shadow-2xl flex items-center gap-3 border border-white/20 backdrop-blur-xl">
                <span className="text-[10px] font-black uppercase tracking-widest">Compare Active</span>
                <button 
                    onClick={() => { 
                        localStorage.removeItem('safebite_compare_item'); 
                        setCompareItem(null); 
                        haptic(); 
                    }}
                    className="bg-black/20 p-1.5 rounded-full hover:bg-black/40 transition-colors"
                >
                    <X size={14} />
                </button>
            </div>
        </div>
      )}

      {/* 📥 PWA INSTALL */}
      {deferredPrompt && (
        <button onClick={handleInstallClick} className="fixed bottom-28 right-5 z-50 bg-[#1DBF73] text-black px-6 py-3.5 rounded-full shadow-[0_0_20px_rgba(29,191,115,0.5)] flex items-center gap-2 animate-bounce font-black border border-white/20 safe-bottom">
          <Download size={20} /> Install App
        </button>
      )}

      {/* 💡 DYNAMIC HEALTH INSIGHT CARD */}
      <div className="w-full max-w-md mt-4 px-1">
          <div className="relative group cursor-pointer overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#121212] to-[#0A0A0A] border border-white/5 p-5 shadow-2xl transition-all duration-500 hover:border-brand-green/30">
              {/* Decorative Glow */}
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-brand-green/5 blur-[50px] group-hover:bg-brand-green/10 transition-all duration-500"></div>
              
              <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-3">
                      <div className="p-2 bg-brand-green/10 rounded-xl text-brand-green">
                          {dailyCard?.type === 'did_you_know' ? <Lightbulb size={16} /> : <AlertTriangle size={16} />}
                      </div>
                      <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">
                          {dailyCard?.type === 'did_you_know' ? (lang === 'hi' ? 'क्या आप जानते हैं?' : 'Did You Know?') : (lang === 'hi' ? 'स्वास्थ्य अलर्ट' : 'Health Alert')}
                      </span>
                  </div>

                  <h2 className="text-lg font-black text-white leading-tight mb-2 group-hover:text-brand-green transition-colors">
                      {dailyCard?.title || (lang === 'hi' ? 'सेफबाइट गाइड' : 'SafeBite Guide')}
                  </h2>

                  <div className="space-y-3">
                      {dailyCard?.poisonName && (
                          <div className="flex items-start gap-2.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 animate-pulse"></div>
                              <p className="text-xs text-gray-400 leading-relaxed italic">
                                  <span className="text-red-400 font-bold uppercase text-[10px] mr-1">{lang === 'hi' ? 'विष:' : 'Poison:'}</span> 
                                  {dailyCard.poisonName}
                              </p>
                          </div>
                      )}
                      
                      <p className="text-[11px] text-gray-500 leading-relaxed font-medium">
                          {dailyCard?.tip || (lang === 'hi' ? 'हमेशा फूड लेबल की जांच करें और सुरक्षित रहें।' : 'Always check food labels and stay safe.')}
                      </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
                      <span className="text-[8px] font-bold text-gray-600 uppercase tracking-widest">
                          {lang === 'hi' ? 'दैनिक जानकारी' : 'Daily Insight'}
                      </span>
                      <div className="flex gap-1">
                          <div className="w-1 h-1 rounded-full bg-brand-green"></div>
                          <div className="w-1 h-1 rounded-full bg-gray-700"></div>
                          <div className="w-1 h-1 rounded-full bg-gray-700"></div>
                      </div>
                  </div>
              </div>
          </div>
      </div>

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
            <Suspense fallback={
                <div className="fixed inset-0 bg-[#0A0A0A] flex flex-col items-center justify-center z-50">
                    <div className="w-12 h-12 border-2 border-brand-green border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-[0.3em] animate-pulse">Initializing Component...</p>
                </div>
            }>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/scan" element={<Scanner />} />
                  <Route path="/result" element={<Result />} />
                  <Route path="/profile" element={<HealthProfile />} />
                  <Route path="/library" element={<PoisonLibrary />} />
                  <Route path="/admin" element={<AdminPanel />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/about" element={<About />} /> 
                  <Route path="/compare" element={<Compare />} /> 
                  <Route path="/dashboard" element={<Dashboard />} /> 
                </Routes>
            </Suspense>
        </div>
        {!isScanPage && <BottomNav />}
    </div>
  );
}

export default App;