import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, ShieldAlert, AlertTriangle, Baby, Skull, Zap, Info, Heart } from 'lucide-react';
import { getLanguage } from './utils/lang';
import { translations } from './utils/translations';

const Compare = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const lang = getLanguage();
    const t = translations[lang];

    const product1 = JSON.parse(localStorage.getItem('safebite_compare_item') || 'null');
    const product2 = location.state?.product || null;

    const [userProfile, setUserProfile] = React.useState(null);
    const API_URL = import.meta.env.VITE_API_URL;
    const deviceId = localStorage.getItem('safebite_device_id');

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await axios.get(`${API_URL}/api/user/${deviceId}`);
                if (res.data.success) setUserProfile(res.data.data);
            } catch (e) { console.error("Profile fetch fail"); }
        };
        fetchUser();
    }, [API_URL, deviceId]);

    useEffect(() => {
        if (!product1 || !product2) {
            navigate('/');
        }
    }, [product1, product2, navigate]);

    if (!product1 || !product2) return null;

    const getStatusColor = (status) => {
        if (status === 'RED') return 'text-red-500';
        if (status === 'YELLOW') return 'text-yellow-500';
        if (status === 'GREEN') return 'text-[#1DBF73]';
        return 'text-gray-400';
    };

    const getStatusBg = (status) => {
        if (status === 'RED') return 'bg-red-500/10 border-red-500/20';
        if (status === 'YELLOW') return 'bg-yellow-500/10 border-yellow-500/20';
        if (status === 'GREEN') return 'bg-[#1DBF73]/10 border-[#1DBF73]/20';
        return 'bg-gray-500/10 border-gray-500/20';
    };

    const ComparisonRow = ({ label, val1, val2, isStatus = false, isRisk = false }) => (
        <div className="mb-8 px-4">
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] text-center mb-3">{label}</p>
            <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 rounded-2xl border flex flex-col items-center text-center ${isStatus ? getStatusBg(val1) : 'bg-white/5 border-white/10'}`}>
                    {isStatus ? (
                        <span className={`font-black text-lg ${getStatusColor(val1)}`}>{val1}</span>
                    ) : (
                        <span className="text-white font-bold text-sm">{val1}</span>
                    )}
                </div>
                <div className={`p-4 rounded-2xl border flex flex-col items-center text-center ${isStatus ? getStatusBg(val2) : 'bg-white/5 border-white/10'}`}>
                    {isStatus ? (
                        <span className={`font-black text-lg ${getStatusColor(val2)}`}>{val2}</span>
                    ) : (
                        <span className="text-white font-bold text-sm">{val2}</span>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-[#0A0A0A] flex flex-col overflow-y-auto safe-top pb-20">
            {/* Header */}
            <div className="p-4 flex items-center justify-between sticky top-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5">
                <button onClick={() => navigate(-1)} className="bg-white/5 border border-white/10 p-2.5 rounded-full text-white">
                    <ArrowLeft size={20} />
                </button>
                <h1 className="text-white font-black uppercase tracking-widest text-[10px]">Product Comparison</h1>
                <div className="w-10"></div>
            </div>

            {/* Product Images & Names */}
            <div className="grid grid-cols-2 gap-3 p-4 mt-2">
                <div className="flex flex-col items-center">
                    <div className="w-full aspect-square bg-white/5 rounded-2xl border border-white/10 overflow-hidden mb-2">
                        <img 
                            src={product1.image || "/product_placeholder.png"} 
                            alt="" 
                            className="w-full h-full object-cover grayscale" 
                            onError={(e) => { e.target.src = "/product_placeholder.png"; }}
                        />
                    </div>
                    <h2 className="text-white font-black text-xs text-center leading-tight truncate w-full px-2">{product1.name}</h2>
                    <p className="text-gray-500 text-[9px] font-bold uppercase mt-1">{product1.brand}</p>
                </div>
                <div className="flex flex-col items-center">
                    <div className="w-full aspect-square bg-white/5 rounded-2xl border border-white/10 overflow-hidden mb-2">
                        <img 
                            src={product2.image || "/product_placeholder.png"} 
                            alt="" 
                            className="w-full h-full object-cover grayscale" 
                            onError={(e) => { e.target.src = "/product_placeholder.png"; }}
                        />
                    </div>
                    <h2 className="text-white font-black text-xs text-center leading-tight truncate w-full px-2">{product2.name}</h2>
                    <p className="text-gray-500 text-[9px] font-bold uppercase mt-1">{product2.brand}</p>
                </div>
            </div>

            {/* Winner Badge */}
            {/* Winner Badge (Personalized) */}
            <div className="px-4 my-4">
                <div className="bg-brand-green/10 border border-brand-green/20 p-3 rounded-2xl flex items-center justify-center gap-3">
                    <Heart className="text-brand-green" size={20} fill="#1DBF7333" />
                    <div className="text-center">
                        <p className="text-brand-green font-black text-[9px] uppercase tracking-widest">Personalized Recommendation</p>
                        <p className="text-white font-bold text-xs mt-0.5">
                            {(() => {
                                const score1 = product1.analysis.totalRiskScore || 0;
                                const score2 = product2.analysis.totalRiskScore || 0;
                                // Simple logic: product with lower score is better for you
                                return score1 <= score2 ? product1.name : product2.name;
                            })()}
                        </p>
                    </div>
                </div>
            </div>

            {/* Comparison Details */}
            <ComparisonRow label="Safety Status" val1={product1.analysis.status} val2={product2.analysis.status} isStatus={true} />
            
            <div className="mb-8 px-4">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] text-center mb-3">Harmful Additives</p>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex flex-col items-center">
                        <span className="text-2xl font-black text-white">{product1.analysis.harmfulIngredients.length}</span>
                        <span className="text-[10px] text-gray-500 font-bold uppercase mt-1">Found</span>
                    </div>
                    <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex flex-col items-center">
                        <span className="text-2xl font-black text-white">{product2.analysis.harmfulIngredients.length}</span>
                        <span className="text-[10px] text-gray-500 font-bold uppercase mt-1">Found</span>
                    </div>
                </div>
            </div>

            <ComparisonRow 
                label="Child Safe" 
                val1={product1.analysis.isChildSafe ? "✅ Yes" : "❌ No"} 
                val2={product2.analysis.isChildSafe ? "✅ Yes" : "❌ No"} 
            />

            {/* Toxicity Alert */}
            <div className="grid grid-cols-2 gap-4 px-4 mb-10">
                <div className="space-y-2">
                    {product1.analysis.harmfulIngredients.slice(0, 3).map((ing, i) => (
                        <div key={i} className="bg-red-500/5 border border-red-500/10 p-2 rounded-lg text-[10px] text-red-300 font-medium text-center truncate">
                            {ing.name}
                        </div>
                    ))}
                </div>
                <div className="space-y-2">
                    {product2.analysis.harmfulIngredients.slice(0, 3).map((ing, i) => (
                        <div key={i} className="bg-red-500/5 border border-red-500/10 p-2 rounded-lg text-[10px] text-red-300 font-medium text-center truncate">
                            {ing.name}
                        </div>
                    ))}
                </div>
            </div>

            <button 
                onClick={() => {
                    localStorage.removeItem('safebite_compare_item');
                    navigate('/');
                }}
                className="mx-6 bg-white text-black font-black py-4 rounded-2xl shadow-xl active:scale-95 transition-all"
            >
                DONE COMPARING
            </button>
        </div>
    );
};

export default Compare;
