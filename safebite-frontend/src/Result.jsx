import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, ShieldAlert, AlertTriangle, ArrowLeft, Baby, ChevronDown, ChevronUp, Info, Leaf, ArrowRight, Flag, X, CheckCircle, Plus, Check, Share2, Search, Skull, Zap, List } from 'lucide-react';
import { getRiskIcon } from './utils/iconMap';
import { getDeviceId } from './utils/device';
import { getLanguage } from './utils/lang';
import { translations, translateRisk } from './utils/translations';
import { getDetoxAdvice } from './utils/detoxHelper';

const Result = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;
    const deviceId = getDeviceId();

    // 🇮🇳 LANGUAGE SETUP
    const lang = getLanguage(); 
    const t = translations[lang]; 

    const [expandedId, setExpandedId] = useState(null);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showFullIngredients, setShowFullIngredients] = useState(false); // ✅ Added Missing State
    const [reportIssue, setReportIssue] = useState('Wrong Ingredients');
    const [reportDesc, setReportDesc] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [reportSuccess, setReportSuccess] = useState(false);
    const [logAdded, setLogAdded] = useState(false);
    const [isReportingMissing, setIsReportingMissing] = useState(false);

    // ✅ FIX: Safe Destructuring
    const product = location.state?.product || null;
    const alternatives = location.state?.alternatives || [];
    const barcode = location.state?.barcode || 'UNKNOWN';

    // ✅ FIX: Extract Analysis with Fallback
    const analysis = product?.analysis || { 
        status: 'UNKNOWN', 
        harmfulIngredients: [], 
        isChildSafe: true, 
        isEdible: true,
        healthAlert: null
    };

    const { status, harmfulIngredients, isChildSafe, isEdible, healthAlert } = analysis;
    const fullIngredientList = product?.ingredients || []; // ✅ Added Missing Variable
    
    const name = product?.name || "Unknown Product";
    const brand = product?.brand || "Unknown Brand";

    // ✅ Detox Tip
    const detoxTip = getDetoxAdvice(harmfulIngredients);

    // Scroll to top
    useEffect(() => { window.scrollTo(0, 0); }, []);

    // --- HELPER: Check if ingredient is harmful ---
    const getIngredientStatus = (ingName) => {
        const harmful = harmfulIngredients.find(h => 
            h.name.toLowerCase() === ingName.toLowerCase() || 
            ingName.toLowerCase().includes(h.name.toLowerCase())
        );
        return harmful ? { isSafe: false, data: harmful } : { isSafe: true };
    };

    // --- HANDLE NO DATA ---
    if (!product) {
        const handleMissingReport = async () => {
            const lastReportTime = localStorage.getItem('last_missing_report');
            if (lastReportTime && Date.now() - lastReportTime < 10 * 60 * 1000) {
                return alert(lang === 'hi' ? "कृपया थोड़ा इंतज़ार करें।" : "Please wait a few minutes before submitting another request.");
            }
            setIsReportingMissing(true);
            try {
                await axios.post(`${API_URL}/api/report`, { 
                    deviceId, barcode, issueType: 'Other', description: 'MISSING PRODUCT' 
                });
                localStorage.setItem('last_missing_report', Date.now());
                alert(lang === 'hi' ? "रिक्वेस्ट भेज दी गई है।" : "Request sent to Admin.");
            } catch (error) { alert("Failed to send request."); }
            finally { setIsReportingMissing(false); }
        };

        return (
            <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center safe-bottom relative">
                <div className="bg-white/5 p-8 rounded-full mb-8 animate-bounce-slow"><Search size={48} className="text-gray-400" /></div>
                <h2 className="text-3xl font-black text-white mb-3">{lang === 'hi' ? 'कोई डेटा नहीं मिला' : 'Unknown Product'}</h2>
                <p className="text-gray-400 mb-10">{lang === 'hi' ? 'यह प्रोडक्ट हमारे डेटाबेस में नहीं है।' : "We don't have this product in our database yet."}</p>
                <button onClick={() => navigate('/scan')} className="w-full bg-white text-black py-4 rounded-2xl font-bold mb-6 hover:bg-gray-200 transition-colors">{lang === 'hi' ? 'फिर से स्कैन करें' : 'Scan Another'}</button>
                <button onClick={handleMissingReport} disabled={isReportingMissing} className="text-sm text-gray-500 underline">
                    {isReportingMissing ? (lang === 'hi' ? 'भेजा जा रहा है...' : 'Sending...') : (lang === 'hi' ? 'रिपोर्ट करें' : 'Report Missing Product')}
                </button>
            </div>
        );
    }

    // Theme Logic
    const theme = {
        RED: { bg: 'bg-red-900/40', text: 'text-red-400', border: 'border-red-500/30', icon: ShieldAlert, label: t.dangerous, gradient: 'from-red-500/20 to-transparent', glow: 'shadow-red-500/50' },
        YELLOW: { bg: 'bg-yellow-900/40', text: 'text-yellow-400', border: 'border-yellow-500/30', icon: AlertTriangle, label: t.moderateRisk, gradient: 'from-yellow-500/20 to-transparent', glow: 'shadow-yellow-500/50' },
        GREEN: { bg: 'bg-green-900/40', text: 'text-[#1DBF73]', border: 'border-[#1DBF73]/30', icon: ShieldCheck, label: t.safeToEat, gradient: 'from-[#1DBF73]/20 to-transparent', glow: 'shadow-[#1DBF73]/50' },
        SAFE: { bg: 'bg-blue-900/40', text: 'text-blue-400', border: 'border-blue-500/30', icon: CheckCircle, label: "SAFE (External)", gradient: 'from-blue-500/20 to-transparent', glow: 'shadow-blue-500/50' }
    }[status] || { bg: 'bg-gray-900', text: 'text-gray-400', border: 'border-gray-500', icon: Info, label: 'Unknown', gradient: '', glow: '' };

    const StatusIcon = theme.icon;

    // Handlers
    const handleLog = async () => { try { await axios.post(`${API_URL}/api/user/log`, { deviceId, barcode: product.barcode }); setLogAdded(true); if(navigator.vibrate) navigator.vibrate(20); } catch (e) { } };
    const handleShare = async () => { if (navigator.share) await navigator.share({ title: 'SafeBite', text: `Check ${name} on SafeBite!`, url: 'https://safebite.app' }); };
    const submitReport = async () => { setIsSubmitting(true); try { await axios.post(`${API_URL}/api/report`, { deviceId, barcode: product.barcode, productName: name, issueType: reportIssue, description: reportDesc }); setReportSuccess(true); setTimeout(() => { setShowReportModal(false); setReportSuccess(false); }, 2000); } catch (e) { alert("Failed"); } setIsSubmitting(false); };
    const handleBack = () => { if (location.state?.fromLibrary) navigate('/library'); else navigate(-1); };

    return (
        <div className="w-full bg-[#0A0A0A] relative min-h-full pt-20 pb-20 overflow-x-hidden safe-top">
            
            {/* HEADER */}
            <div className={`relative ${theme.bg} pb-12 rounded-b-[3rem] border-b ${theme.border} overflow-hidden`}>
                <div className={`absolute inset-0 bg-gradient-to-b ${theme.gradient} opacity-50`}></div>
                
                <div className="p-4 flex items-center justify-between relative z-10">
                    <button onClick={handleBack} className="bg-black/20 backdrop-blur-md border border-white/10 p-2.5 rounded-full text-white hover:bg-white/10 transition-transform active:scale-90"><ArrowLeft size={24} /></button>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase">{t.analysisReport}</span>
                    <button onClick={() => setShowReportModal(true)} className="bg-black/20 backdrop-blur-md border border-white/10 p-2.5 rounded-full text-white/60 hover:text-white transition-transform active:scale-90"><Flag size={20} /></button>
                </div>

                <div className="flex flex-col items-center mt-4 px-6 text-center relative z-10">
                    
                    {/* Personalized Alert */}
                    {healthAlert && (
                        <div className="mb-6 animate-pulse w-full max-w-xs">
                            <div className="bg-red-900/90 border border-red-500 p-4 rounded-2xl shadow-[0_0_30px_rgba(239,68,68,0.5)] flex flex-col items-center gap-2">
                                <div className="flex items-center gap-2 text-white font-black text-sm uppercase tracking-wide"><Skull size={18} /> Health Hazard</div>
                                <p className="text-white text-xs font-bold leading-tight bg-red-500/20 px-3 py-1.5 rounded-lg border border-red-500/30">{healthAlert.msg}</p>
                            </div>
                        </div>
                    )}

                    <div className={`bg-black/30 p-5 rounded-full mb-5 ring-1 ring-white/10 backdrop-blur-xl ${theme.glow}`}>
                        <StatusIcon size={64} className={theme.text} />
                    </div>
                    <h1 className={`text-4xl font-black ${theme.text} tracking-tighter`}>{theme.label}</h1>
                    <p className="text-white font-bold text-lg mt-3 leading-snug">{name}</p>
                    <p className="text-gray-400 text-sm mt-1 mb-6 font-medium uppercase tracking-wide">{brand}</p>

                    <div className="flex gap-3 w-full max-w-xs justify-center">
                        <button onClick={handleLog} disabled={logAdded} className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl font-bold shadow-lg border border-white/5 transition-all active:scale-95 ${logAdded ? 'bg-green-500/20 text-green-400' : 'bg-white text-black'}`}>
                            {logAdded ? <Check size={18} /> : <Plus size={18} />} <span>{logAdded ? t.addedLog : t.iAteThis}</span>
                        </button>
                        <button onClick={handleShare} className="flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl font-bold shadow-lg bg-[#1DBF73] text-black hover:bg-[#15a362] transition-all active:scale-95">
                            <Share2 size={20} /> <span>Share</span>
                        </button>
                    </div>
                </div>

                {!isChildSafe && (
                    <div className="mx-6 mt-8 bg-red-900/30 border border-red-500/30 text-red-200 text-xs p-3.5 rounded-2xl text-center font-bold flex items-center justify-center gap-2 animate-pulse">
                        <Baby size={18} /> {t.childWarning}
                    </div>
                )}
            </div>

            {/* CONTENT */}
            <div className="px-5 -mt-6 relative z-10 space-y-6 max-w-md mx-auto">
                
                {/* 1. UGLY TRUTH CARD (Shown when Full List is OFF) */}
                {!showFullIngredients && (
                    <div className="bg-[#121212] rounded-[2rem] p-6 shadow-2xl border border-white/5 animate-fade-in">
                        <div className="flex justify-between items-center mb-5">
                            <h3 className="font-bold text-white text-lg">{t.uglyTruth}</h3>
                            <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase">
                                {harmfulIngredients.length} {t.toxins}
                            </span>
                        </div>

                        {detoxTip && status !== 'GREEN' && (
                            <div className="mb-6 bg-indigo-900/20 border border-indigo-500/30 p-4 rounded-2xl flex gap-3 items-start">
                                <Zap className="text-indigo-400 shrink-0 mt-0.5" size={18} />
                                <div>
                                    <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-1">{detoxTip.title}</h4>
                                    <p className="text-gray-400 text-xs leading-snug">{detoxTip.tip}</p>
                                </div>
                            </div>
                        )}

                        {harmfulIngredients.length > 0 ? (
                            <div className="space-y-3">
                                {harmfulIngredients.map((ing, index) => (
                                    <div key={index} onClick={() => setExpandedId(expandedId === index ? null : index)} className={`border rounded-2xl overflow-hidden transition-all ${expandedId === index ? 'bg-white/5 border-white/10' : 'bg-black/40 border-white/5 hover:border-white/10'}`}>
                                        <div className="p-4 flex items-center gap-3 cursor-pointer">
                                            <div className="bg-black/50 p-2.5 rounded-xl border border-white/5">
                                                {getRiskIcon(ing.riskCategory)}
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="font-bold text-gray-200 capitalize text-sm">{ing.name}</h4>
                                                <p className={`text-[10px] font-bold mt-0.5 uppercase ${theme.text}`}>{translateRisk(ing.riskCategory, lang)}</p>
                                            </div>
                                            {expandedId === index ? <ChevronUp size={16} className="text-gray-500"/> : <ChevronDown size={16} className="text-gray-500"/>}
                                        </div>
                                        {expandedId === index && (
                                            <div className="px-4 pb-5 pt-0 text-sm text-gray-400 border-t border-white/5 mt-2 pt-3">
                                                <p className="leading-relaxed text-xs"><span className="font-bold text-white block mb-1">{t.whyBad}</span> {ing.description}</p>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 bg-green-900/10 rounded-2xl border border-green-500/20 border-dashed">
                                <ShieldCheck className="mx-auto text-[#1DBF73] mb-2" size={32} />
                                <p className="text-[#1DBF73] font-bold text-sm">Clean Label! No Toxins Found.</p>
                            </div>
                        )}
                    </div>
                )}

                {/* ✅ 2. FULL INGREDIENT BREAKDOWN (Restored Feature) */}
                {showFullIngredients && (
                    <div className="bg-[#121212] rounded-[2rem] p-6 shadow-2xl border border-white/5 animate-fade-in">
                        <div className="flex justify-between items-center mb-5">
                            <h3 className="font-bold text-white text-lg">Full Ingredients</h3>
                            <button onClick={() => setShowFullIngredients(false)} className="text-xs text-gray-400 hover:text-white underline">Show Less</button>
                        </div>
                        
                        <div className="space-y-2">
                            {fullIngredientList.length > 0 ? fullIngredientList.map((ingName, idx) => {
                                const { isSafe, data } = getIngredientStatus(ingName);
                                return (
                                    <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between ${isSafe ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                                        <div>
                                            <p className={`text-sm font-bold capitalize ${isSafe ? 'text-gray-200' : 'text-red-300'}`}>{ingName}</p>
                                            {!isSafe && <p className="text-[10px] text-red-400 uppercase font-bold mt-0.5">{data.riskCategory}</p>}
                                            {isSafe && <p className="text-[10px] text-green-500 uppercase font-bold mt-0.5">✅ Safe</p>}
                                        </div>
                                        {!isSafe && <AlertTriangle size={16} className="text-red-500" />}
                                        {isSafe && <CheckCircle size={16} className="text-green-500/50" />}
                                    </div>
                                );
                            }) : (
                                <p className="text-gray-500 text-center text-sm py-4">Ingredient list not available.</p>
                            )}
                        </div>
                    </div>
                )}

                {/* TOGGLE BUTTON */}
                <button 
                    onClick={() => setShowFullIngredients(!showFullIngredients)}
                    className="w-full py-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 text-sm font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2 mb-4"
                >
                    <List size={16} />
                    {showFullIngredients ? "Hide Full List" : "View All Ingredients"}
                </button>

                {/* ALTERNATIVES */}
                {!showFullIngredients && alternatives.length > 0 && status !== 'GREEN' && (
                    <div className="animate-fade-in-up">
                        <div className="flex items-center gap-2 mb-4 px-2">
                            <Leaf className="text-[#1DBF73]" size={18} />
                            <h3 className="font-bold text-white text-lg">{t.saferOptions}</h3>
                        </div>
                        <div className="space-y-3">
                            {alternatives.map((alt, index) => (
                                <div key={index} onClick={() => navigate('/result', { state: { product: alt, barcode: alt.barcode } })} className="bg-[#121212] rounded-2xl p-4 shadow-lg border border-white/5 flex items-center gap-4 hover:border-[#1DBF73]/30 transition-colors cursor-pointer active:scale-95">
                                    <div className="w-14 h-14 bg-white/5 rounded-xl overflow-hidden shrink-0 border border-white/5">
                                        <img src={alt.image || "https://placehold.co/100"} alt={alt.name} className="w-full h-full object-cover opacity-80"/>
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-white text-sm truncate">{alt.name}</h4>
                                        <p className="text-gray-500 text-[10px] mt-1 font-medium uppercase truncate">{alt.brand}</p>
                                        <div className="mt-2 inline-flex items-center gap-1 bg-[#1DBF73]/10 text-[#1DBF73] px-2 py-0.5 rounded-md text-[10px] font-bold border border-[#1DBF73]/20">
                                            <ShieldCheck size={10} /> {t.safeChoice}
                                        </div>
                                    </div>
                                    <ArrowRight size={16} className="text-gray-500" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                
                {/* NOT EATABLE WARNING */}
                {!isEdible && (
                    <div className="text-center p-4 rounded-2xl bg-blue-900/20 border border-blue-500/30">
                        <Info className="mx-auto text-blue-400 mb-2" />
                        <p className="text-blue-200 text-xs font-bold">External Use Product (Not Food)</p>
                    </div>
                )}

                <p className="text-center text-[10px] text-gray-700 pb-8 px-4 leading-relaxed mt-4">
                    {t.legalFooter}
                </p>
            </div>

            {/* REPORT MODAL */}
            {showReportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
                    <div className="bg-[#121212] rounded-[2rem] w-full max-w-sm p-6 shadow-2xl border border-white/10">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg text-white">Report Issue</h3>
                            <button onClick={() => setShowReportModal(false)}><X size={20} className="text-gray-400 hover:text-white"/></button>
                        </div>
                        {!reportSuccess ? (
                            <div className="space-y-4">
                                <select className="w-full bg-black border border-white/10 rounded-xl p-3 text-white focus:border-[#1DBF73] outline-none" value={reportIssue} onChange={(e) => setReportIssue(e.target.value)}>
                                    <option>Wrong Ingredients</option><option>Incorrect Risk</option><option>Barcode Error</option><option>Other</option>
                                </select>
                                <textarea className="w-full bg-black border border-white/10 rounded-xl p-3 text-white h-24 focus:border-[#1DBF73] outline-none" placeholder="Details..." value={reportDesc} onChange={(e) => setReportDesc(e.target.value)}></textarea>
                                <button onClick={submitReport} disabled={isSubmitting} className="w-full bg-[#1DBF73] text-black font-bold py-3 rounded-xl hover:bg-[#15a362] transition-colors">{isSubmitting ? 'Sending...' : 'Submit Report'}</button>
                            </div>
                        ) : (
                            <div className="text-center py-8"><CheckCircle size={32} className="text-[#1DBF73] mx-auto mb-2" /><p className="text-white font-bold">Report Sent Successfully!</p></div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Result;