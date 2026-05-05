import React, { useState, useEffect } from 'react'; 
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Skull, AlertTriangle, CheckCircle, Database, WifiOff, Info, Zap } from 'lucide-react';
import { getDeviceId } from './utils/device';

const PoisonLibrary = () => {
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [localResults, setLocalResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [lastSynced, setLastSynced] = useState(localStorage.getItem('safebite_library_synced') || null);
  const [userProfile, setUserProfile] = useState(null);
  const deviceId = getDeviceId();

  // --- 📦 OFFLINE CACHE LOGIC ---
  useEffect(() => {
    window.scrollTo(0, 0);

    const syncLibrary = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/content/ingredients`);
            localStorage.setItem('safebite_poison_db', JSON.stringify(res.data.data));
            const now = new Date().toLocaleString();
            localStorage.setItem('safebite_library_synced', now);
            setLastSynced(now);
            console.log("🟢 Poison Library Synced Offline");
        } catch (e) {
            console.warn("⚠️ Could not sync library, using cached data.");
        }
    };

    const fetchUser = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/user/${deviceId}`);
            if (res.data.success) setUserProfile(res.data.data);
        } catch (e) { console.error("Profile fetch fail"); }
    };

    syncLibrary();
    fetchUser();

    const handleStatus = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
        window.removeEventListener('online', handleStatus);
        window.removeEventListener('offline', handleStatus);
    };
  }, [API_URL]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setSearched(false);
    
    // 1. LOCAL SEARCH (Offline Ready)
    const localDb = JSON.parse(localStorage.getItem('safebite_poison_db') || '[]');
    const localMatches = localDb.filter(i => 
        i.name.toLowerCase().includes(query.toLowerCase()) || 
        i.aliases.some(a => a.toLowerCase().includes(query.toLowerCase()))
    );
    setLocalResults(localMatches);

    // 2. REMOTE SEARCH (If Online)
    if (navigator.onLine) {
        try {
            const res = await axios.get(`${API_URL}/api/products/search-ingredient?query=${query}`);
            setResults(res.data.data);
        } catch {
            setResults([]);
        }
    } else {
        setResults([]);
    }

    setSearching(false);
    setSearched(true);
    if (document.activeElement) document.activeElement.blur();
  };

  const checkPersonalRisk = (ingredient) => {
    if (!userProfile?.healthProfile) return null;
    const { conditions = [], allergens = [] } = userProfile.healthProfile;
    
    const allRisks = [...conditions, ...allergens];
    const ingredientText = (ingredient.name + ' ' + (ingredient.aliases || []).join(' ')).toLowerCase();

    for (let risk of allRisks) {
        if (ingredientText.includes(risk.toLowerCase())) {
            return risk;
        }
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-28 pb-10 px-4 relative">
      
      {/* 🟢 HEADER */}
      <div className="fixed top-0 left-0 right-0 z-30 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 safe-top">
        <div className="p-4 flex items-center gap-4 max-w-md mx-auto">
            <button onClick={() => navigate('/')} className="p-2.5 rounded-full bg-white/5 border border-white/5 text-white active:scale-90">
                <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-black flex items-center gap-2 text-white tracking-tight">
                <Skull className="text-red-500" size={24} /> 
                <span>Poison <span className="text-[#1DBF73]">Library</span></span>
            </h1>
            {isOffline && (
                <div className="ml-auto bg-orange-500/10 text-orange-400 px-2 py-1 rounded-lg text-[8px] font-black uppercase flex items-center gap-1 border border-orange-500/20">
                    <WifiOff size={10} /> Offline
                </div>
            )}
        </div>
      </div>

      <div className="max-w-md mx-auto">
          
        {/* 🔍 SEARCH BAR (Hyper Compact) */}
        <div className="mt-2 mb-4 relative z-10">
            <form onSubmit={handleSearch} className="relative group">
                <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                    <Search className="text-gray-600" size={16} />
                </div>
                <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search E-codes or ingredients..."
                    className="w-full bg-[#121212] text-white py-2.5 pl-10 pr-16 rounded-xl border border-white/5 outline-none focus:border-[#1DBF73]/30 transition-all text-sm"
                />
                <button type="submit" className="absolute right-1.5 top-1.5 bottom-1.5 bg-[#1DBF73] text-black px-4 rounded-lg font-black text-xs active:scale-95">
                    {searching ? <div className="w-3 h-3 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : 'Find'}
                </button>
            </form>
        </div>

        {/* 📉 SEARCH RESULTS */}
        <div className="space-y-6">
            
            {/* A. LOCAL DATABASE MATCHES (Hyper Compact) */}
            {localResults.length > 0 && (
                <div className="animate-fade-in">
                    <h3 className="text-[9px] text-indigo-400 font-black uppercase tracking-widest mb-2 ml-1 flex items-center gap-1.5">
                        <Zap size={10} /> Ingredient Definitions
                    </h3>
                    <div className="space-y-2">
                        {localResults.map((ing, idx) => (
                            <div key={idx} className="bg-white/5 border border-white/5 p-3 rounded-xl relative overflow-hidden group">
                                {checkPersonalRisk(ing) && (
                                    <div className="absolute top-0 right-0 bg-red-500/20 text-red-500 text-[8px] font-black px-2 py-0.5 rounded-bl-lg border-b border-l border-red-500/30 flex items-center gap-1 animate-pulse z-10">
                                        <AlertTriangle size={8} /> PERSONAL RISK: {checkPersonalRisk(ing).toUpperCase()}
                                    </div>
                                )}
                                <div className="flex justify-between items-start mb-1">
                                    <h4 className="text-white font-bold text-xs capitalize">{ing.name}</h4>
                                    <span className="bg-indigo-500/10 text-indigo-400 text-[8px] font-black px-1.5 py-0.5 rounded uppercase border border-indigo-500/10">
                                        {ing.riskCategory}
                                    </span>
                                </div>
                                <p className="text-gray-500 text-[10px] leading-snug">{ing.description}</p>
                                <div className="mt-2 flex items-center gap-2">
                                    <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                                        <div className="h-full bg-indigo-500" style={{width: `${ing.riskLevel * 10}%`}}></div>
                                    </div>
                                    <span className="text-[8px] text-indigo-400 font-bold uppercase">Risk: {ing.riskLevel}/10</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* B. PRODUCT MATCHES (Hyper Compact) */}
            {results.length > 0 && (
                <div className="animate-fade-in-up">
                    <h3 className="text-[9px] text-brand-green font-black uppercase tracking-widest mb-2 ml-1 flex items-center gap-1.5">
                        <Database size={10} /> Products
                    </h3>
                    <div className="space-y-2">
                        {results.map(p => (
                            <div key={p._id} onClick={() => navigate('/result', { state: { product: p, barcode: p.barcode, fromLibrary: true } })} className="bg-white/5 p-2 rounded-xl border border-white/5 flex gap-3 active:scale-95 transition-all">
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-white/5 border border-white/5">
                                    <img 
                                        src={p.image || '/product_placeholder.png'} 
                                        className="w-full h-full object-cover" 
                                        alt="" 
                                        onError={(e) => { e.target.src = "/product_placeholder.png"; }}
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-white font-bold text-xs truncate">{p.name}</h4>
                                    <p className="text-[9px] text-gray-600 uppercase font-medium">{p.brand}</p>
                                    <div className={`mt-1 inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${p.analysis.status === 'RED' ? 'bg-red-500/10 text-red-400' : 'bg-brand-green/10 text-brand-green'}`}>
                                        {p.analysis.status}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty State */}
            {searched && results.length === 0 && localResults.length === 0 && (
                <div className="text-center py-20 opacity-40">
                    <Skull size={48} className="mx-auto mb-4" />
                    <p className="font-bold">No match found in library</p>
                </div>
            )}

            {/* Default Offline Tip (Hyper Compact) */}
            {!searched && localResults.length === 0 && (
                <div className="bg-white/5 border border-dashed border-white/5 p-5 rounded-xl text-center">
                    <Info className="mx-auto text-gray-700 mb-2" size={24} />
                    <p className="text-gray-500 text-[11px] font-medium leading-relaxed">Search for E-numbers (e.g. E621) or chemicals to see their harmful effects offline.</p>
                    {lastSynced && (
                        <p className="text-[8px] text-gray-700 mt-2 font-black uppercase tracking-widest">
                            Synced: {lastSynced}
                        </p>
                    )}
                </div>
            )}

        </div>
      </div>
    </div>
  );
};

export default PoisonLibrary;