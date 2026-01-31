import React, { useState, useEffect } from 'react'; 
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Skull, AlertTriangle, CheckCircle, Database } from 'lucide-react';

const PoisonLibrary = () => {
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  // ✅ FIX: Scroll to top immediately when this page opens
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setSearched(false);
    
    // Mobile Keyboard ko band karne ke liye (Better UX)
    if (document.activeElement) {
        document.activeElement.blur();
    }

    try {
      const res = await axios.get(`${API_URL}/api/products/search-ingredient?query=${query}`);
      setResults(res.data.data);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
      setSearched(true);
    }
  };

  return (
    // 🌑 PREMIUM DARK CONTAINER
    <div className="min-h-screen bg-[#0A0A0A] pt-24 pb-10 px-4 relative">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-[#1DBF73]/5 blur-[100px] rounded-full pointer-events-none"></div>

      {/* 🟢 HEADER (Fixed Glass) */}
      <div className="fixed top-0 left-0 right-0 z-30 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 safe-top">
        <div className="p-4 flex items-center gap-4 max-w-md mx-auto">
            <button onClick={() => navigate('/')} className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all active:scale-90 border border-white/5">
                <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-black flex items-center gap-2 text-white tracking-tight">
                <Skull className="text-red-500" size={24} /> 
                <span>Poison <span className="text-[#1DBF73]">Library</span></span>
            </h1>
        </div>
      </div>

      <div className="max-w-md mx-auto">
          
        {/* 🔍 SEARCH BAR (Premium Input) */}
        <div className="mb-8 relative z-10">
            <form onSubmit={handleSearch} className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                    <Search className="text-gray-500 group-focus-within:text-[#1DBF73] transition-colors" size={20} />
                </div>
                <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search ingredients (e.g. Palm Oil)..."
                    className="w-full bg-[#121212] text-white placeholder-gray-600 p-4 pl-12 rounded-2xl border border-white/10 outline-none focus:border-[#1DBF73]/50 focus:bg-white/5 transition-all shadow-lg"
                    enterKeyHint="search"
                    inputMode="search"
                />
                <button 
                    type="submit" 
                    disabled={searching}
                    className="absolute right-2 top-2 bottom-2 bg-[#1DBF73] hover:bg-[#15a362] text-black px-5 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-50"
                >
                    {searching ? <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : 'Find'}
                </button>
            </form>
            <p className="text-[10px] text-gray-500 mt-3 ml-2 uppercase tracking-wider font-bold">
                Reverse Search Database
            </p>
        </div>

        {/* 📉 RESULTS LIST */}
        <div className="space-y-4">
            
            {/* Empty State */}
            {searched && results.length === 0 && (
                <div className="text-center py-16 opacity-60">
                    <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                        <Database size={32} className="text-gray-500" />
                    </div>
                    <p className="text-gray-400 font-medium">No product found with "{query}"</p>
                    <p className="text-xs text-gray-600 mt-1">Try searching for generic terms like "Sugar"</p>
                </div>
            )}

            {/* Product Cards */}
            {results.map(p => (
                <div key={p._id} 
                     onClick={() => navigate('/result', { 
                         state: { 
                             product: p, 
                             barcode: p.barcode,
                             fromLibrary: true // ✅ FIX: Navigation context fix
                         } 
                     })} 
                     className="bg-[#121212] p-4 rounded-2xl border border-white/5 flex gap-4 animate-fade-in-up hover:border-[#1DBF73]/30 transition-all cursor-pointer active:scale-[0.98] group">
                    
                    {/* Image */}
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-white/5 border border-white/5 flex-shrink-0">
                        <img src={p.image || 'https://placehold.co/100'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={p.name} />
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-white leading-tight truncate text-lg">{p.name}</h3>
                        <p className="text-xs text-gray-500 mb-3 font-medium uppercase tracking-wide">{p.brand}</p>

                        <div className="flex flex-wrap gap-2">
                            {p.analysis.status === 'RED' && (
                                <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                                    <AlertTriangle size={12} fill="currentColor" className="opacity-50"/> DANGEROUS
                                </span>
                            )}
                            {p.analysis.status === 'YELLOW' && (
                                <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                                    <AlertTriangle size={12} fill="currentColor" className="opacity-50"/> MODERATE
                                </span>
                            )}
                            {p.analysis.status === 'GREEN' && (
                                <span className="bg-[#1DBF73]/10 text-[#1DBF73] border border-[#1DBF73]/20 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                                    <CheckCircle size={12} fill="currentColor" className="opacity-50"/> SAFE CHOICE
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default PoisonLibrary;