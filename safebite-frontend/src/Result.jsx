import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, ShieldAlert, AlertTriangle, ArrowLeft, Baby, ChevronDown, ChevronUp, Info, Leaf, ArrowRight, Flag, X, CheckCircle, Plus, Check, Share2, Search } from 'lucide-react';
import { getRiskIcon } from './utils/iconMap';
import { getDeviceId } from './utils/device';
import { getLanguage } from './utils/lang';
import { translations, translateRisk } from './utils/translations';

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
    const [reportIssue, setReportIssue] = useState('Wrong Ingredients');
    const [reportDesc, setReportDesc] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [reportSuccess, setReportSuccess] = useState(false);
    const [logAdded, setLogAdded] = useState(false);
    
    // STATE FOR MISSING PRODUCT REPORT
    const [isReportingMissing, setIsReportingMissing] = useState(false);

    const { product, alternatives, barcode } = location.state || {};

    // --- HANDLE NO DATA (PREMIUM DARK UI) ---
    if (!product) {
        const handleMissingReport = async () => {
            const lastReportTime = localStorage.getItem('last_missing_report');
            if (lastReportTime && Date.now() - lastReportTime < 10 * 60 * 1000) {
                return alert(lang === 'hi'
                    ? "कृपया कुछ समय बाद फिर प्रयास करें।"
                    : "Please wait a few minutes before submitting another request.");
            }

            setIsReportingMissing(true);
            try {
                await axios.post(`${API_URL}/api/report`, { 
                    deviceId, 
                    barcode: barcode || 'UNKNOWN',
                    issueType: 'Other', 
                    description: 'MISSING PRODUCT: User scanned this barcode and found no data. Please add it.'
                });
                
                localStorage.setItem('last_missing_report', Date.now());
                alert(lang === 'hi' ? "धन्यवाद! रिक्वेस्ट भेज दी गई है।" : "Thanks! Request sent to Admin.");
            } catch (error) {
                alert("Failed to send request.");
            } finally {
                setIsReportingMissing(false);
            }
        };

        return (
            <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center safe-bottom relative overflow-hidden">
                {/* Background Glow */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gray-500/10 blur-[100px] rounded-full pointer-events-none"></div>

                <div className="bg-white/5 border border-white/10 p-8 rounded-full shadow-[0_0_30px_rgba(255,255,255,0.05)] mb-8 animate-bounce-slow backdrop-blur-md">
                    <Search size={48} className="text-gray-400" />
                </div>
                <h2 className="text-3xl font-black text-white mb-3 tracking-tight">
                    {lang === 'hi' ? 'कोई डेटा नहीं मिला' : 'Unknown Product'}
                </h2>
                <p className="text-gray-400 mb-10 max-w-xs mx-auto leading-relaxed">
                    {lang === 'hi' 
                        ? 'यह प्रोडक्ट हमारे डेटाबेस में नहीं है।' 
                        : "We don't have this product in our database yet."}
                </p>

                <button onClick={() => navigate('/scan')} className="w-full bg-white text-black py-4 rounded-2xl font-bold shadow-lg mb-6 active:scale-95 transition-transform hover:bg-gray-200">
                    {lang === 'hi' ? 'फिर से स्कैन करें' : 'Scan Another Product'}
                </button>

                <button 
                    onClick={handleMissingReport}
                    disabled={isReportingMissing}
                    className="text-sm font-bold text-gray-500 hover:text-white transition-colors underline decoration-dotted decoration-gray-600 underline-offset-4"
                >
                    {isReportingMissing 
                        ? (lang === 'hi' ? 'भेजा जा रहा है...' : 'Sending Request...') 
                        : (lang === 'hi' ? 'क्या यह प्रोडक्ट छूट गया? रिपोर्ट करें' : 'Found a missing product? Report to us')}
                </button>
            </div>
        );
    }

    const { name, brand, analysis } = product;
    const { status, harmfulIngredients, isChildSafe } = analysis;

    // Premium Theme Logic (Dark Mode)
    const theme = {
        RED: { 
            bg: 'bg-red-900/40', 
            text: 'text-red-400', 
            border: 'border-red-500/30', 
            icon: ShieldAlert, 
            label: t.dangerous,
            glow: 'shadow-[0_0_30px_rgba(220,38,38,0.3)]',
            gradient: 'from-red-500/20 to-transparent'
        },
        YELLOW: { 
            bg: 'bg-yellow-900/40', 
            text: 'text-yellow-400', 
            border: 'border-yellow-500/30', 
            icon: AlertTriangle, 
            label: t.moderateRisk,
            glow: 'shadow-[0_0_30px_rgba(234,179,8,0.3)]',
            gradient: 'from-yellow-500/20 to-transparent'
        },
        GREEN: { 
            bg: 'bg-green-900/40', 
            text: 'text-[#1DBF73]', 
            border: 'border-[#1DBF73]/30', 
            icon: ShieldCheck, 
            label: t.safeToEat,
            glow: 'shadow-[0_0_30px_rgba(29,191,115,0.3)]',
            gradient: 'from-[#1DBF73]/20 to-transparent'
        }
    }[status] || { 
        bg: 'bg-gray-900/40', 
        text: 'text-gray-400', 
        border: 'border-gray-500/30', 
        icon: Info, 
        label: t.unknown,
        glow: '',
        gradient: 'from-gray-500/20 to-transparent'
    };

    const StatusIcon = theme.icon;

    // Log Logic
    const handleLog = async () => {
        try {
            await axios.post(`${API_URL}/api/user/log`, { deviceId, barcode: product.barcode });
            setLogAdded(true);
            if (navigator.vibrate) navigator.vibrate(20);
        } catch (error) { alert("Failed to log."); }
    };

    const handleShare = async () => {
        const mood = status === 'RED' ? '🚨 WARNING!' : status === 'GREEN' ? '✅ SAFE!' : '⚠️ MODERATE RISK!';
        const link = 'https://safebite.app'; 
        const text = `🛡️ *SafeBite Alert*\n\n${mood}\nProduct: *${name}*\nResult: *${theme.label}*\n\nCheck what you eat before you regret it.\nScan on SafeBite 👇\n${link}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'SafeBite Alert',
                    text: text,
                    url: link,
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        }
    };

    const submitReport = async () => {
        setIsSubmitting(true);
        try {
            await axios.post(`${API_URL}/api/report`, {
                deviceId,
                barcode: product.barcode,
                productName: name,
                issueType: reportIssue,
                description: reportDesc
            });
            setReportSuccess(true);
            setTimeout(() => { setShowReportModal(false); setReportSuccess(false); setReportDesc(''); }, 2000);
        } catch (error) { alert("Failed to submit report"); }
        setIsSubmitting(false);
    };

    return (
        // 🌑 PREMIUM DARK CONTAINER
        <div className="w-full bg-[#0A0A0A] relative min-h-full pt-20 pb-20 overflow-x-hidden">
            
            {/* --- HEADER (Glassmorphism + Neon) --- */}
            <div className={`relative ${theme.bg} pb-12 rounded-b-[3rem] border-b ${theme.border} overflow-hidden`}>
                
                {/* Background Gradient Mesh */}
                <div className={`absolute inset-0 bg-gradient-to-b ${theme.gradient} opacity-50`}></div>
                
                <div className="p-4 flex items-center justify-between safe-top relative z-10">
                    <button onClick={() => navigate(-1)} className="bg-black/20 backdrop-blur-md border border-white/10 p-2.5 rounded-full text-white hover:bg-white/10 transition-transform active:scale-90">
                        <ArrowLeft size={24} />
                    </button>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase">{t.analysisReport}</span>
                    <button onClick={() => setShowReportModal(true)} className="bg-black/20 backdrop-blur-md border border-white/10 p-2.5 rounded-full text-white/60 hover:text-red-400 hover:bg-red-500/10 transition-transform active:scale-90">
                        <Flag size={20} />
                    </button>
                </div>

                <div className="flex flex-col items-center mt-4 px-6 text-center relative z-10">
                    <div className={`bg-black/30 p-5 rounded-full mb-5 ring-1 ring-white/10 backdrop-blur-xl animate-bounce-slow ${theme.glow}`}>
                        <StatusIcon size={64} className={theme.text} />
                    </div>
                    <h1 className={`text-4xl font-black ${theme.text} tracking-tighter drop-shadow-lg`}>{theme.label}</h1>
                    <p className="text-white font-bold text-lg mt-3 leading-snug">{name}</p>
                    <p className="text-gray-400 text-sm mt-1 mb-6 font-medium tracking-wide uppercase">{brand}</p>

                    {/* ACTION BUTTONS */}
                    <div className="flex gap-3 w-full max-w-xs justify-center">
                        <button 
                            onClick={handleLog}
                            disabled={logAdded}
                            className={`flex-1 min-w-0 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl font-bold shadow-lg transition-all active:scale-95 border border-white/5 backdrop-blur-md ${
                                logAdded ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-white text-black hover:bg-gray-200'
                            }`}
                        >
                            {logAdded ? <Check size={18} className="shrink-0" /> : <Plus size={18} className="shrink-0" />}
                            <span className="truncate text-sm">{logAdded ? t.addedLog : t.iAteThis}</span>
                        </button>

                        <button 
                            onClick={handleShare}
                            className="flex-1 min-w-0 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl font-bold shadow-lg bg-[#1DBF73] text-black hover:bg-[#15a362] transition-all active:scale-95"
                        >
                            <Share2 size={20} className="shrink-0" />
                            <span className="truncate text-sm">Share</span>
                        </button>
                    </div>
                </div>

                {!isChildSafe && (
                    <div className="mx-6 mt-8 bg-red-900/30 border border-red-500/30 text-red-200 text-xs p-3.5 rounded-2xl text-center font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(220,38,38,0.1)] animate-pulse backdrop-blur-sm">
                        <Baby size={18} />
                        {t.childWarning}
                    </div>
                )}
            </div>

            {/* --- CONTENT (Dark Tiles) --- */}
            <div className="px-5 -mt-6 relative z-10 space-y-6 max-w-md mx-auto">
                
                {/* UGLY TRUTH */}
                <div className="bg-[#121212] rounded-[2rem] p-6 shadow-2xl border border-white/5">
                    <div className="flex justify-between items-center mb-5">
                        <h3 className="font-bold text-white text-lg tracking-tight">{t.uglyTruth}</h3>
                        <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                            {harmfulIngredients.length} {t.toxins}
                        </span>
                    </div>

                    {harmfulIngredients.length > 0 ? (
                        <div className="space-y-3">
                            {harmfulIngredients.map((ing, index) => (
                                <div key={index} 
                                    onClick={() => setExpandedId(expandedId === index ? null : index)}
                                    className={`border rounded-2xl transition-all overflow-hidden ${expandedId === index ? 'bg-white/5 border-white/10' : 'bg-black/40 border-white/5 hover:border-white/10'}`}
                                >
                                    <div className="p-4 flex items-center gap-3 cursor-pointer">
                                        <div className="bg-black/50 p-2.5 rounded-xl border border-white/5">
                                            {getRiskIcon(ing.riskCategory)}
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-200 capitalize text-sm">{ing.name}</h4>
                                            <p className={`text-[10px] font-bold mt-0.5 tracking-wide uppercase ${theme.text}`}>
                                                {translateRisk(ing.riskCategory, lang)}
                                            </p>
                                        </div>
                                        {expandedId === index ? <ChevronUp size={16} className="text-gray-500"/> : <ChevronDown size={16} className="text-gray-500"/>}
                                    </div>

                                    {expandedId === index && (
                                        <div className="px-4 pb-5 pt-0 text-sm text-gray-400 border-t border-white/5 mt-2 pt-3">
                                            <p className="leading-relaxed text-xs">
                                                <span className="font-bold text-white block mb-1">{t.whyBad}</span> {ing.description}
                                            </p>
                                            <div className="mt-4 text-[10px] text-gray-500 bg-black/40 p-2.5 rounded-lg border border-white/5 italic flex items-start gap-2">
                                                <Info size={12} className="shrink-0 mt-0.5" />
                                                {t.freqCons}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 bg-green-900/10 rounded-2xl border border-green-500/20 border-dashed">
                            <ShieldCheck className="mx-auto text-[#1DBF73] mb-2 opacity-80" size={32} />
                            <p className="text-[#1DBF73] font-bold text-sm tracking-wide">Clean Label! No Toxins Found.</p>
                        </div>
                    )}
                </div>

                {/* ALTERNATIVES (Dark Glass Cards) */}
                {alternatives && alternatives.length > 0 && status !== 'GREEN' && (
                    <div className="animate-fade-in-up">
                        <div className="flex items-center gap-2 mb-4 px-2">
                            <Leaf className="text-[#1DBF73]" size={18} />
                            <h3 className="font-bold text-white text-lg tracking-tight">{t.saferOptions}</h3>
                        </div>

                        <div className="space-y-3">
                            {alternatives.map((alt, index) => (
                                <div key={index} className="bg-[#121212] rounded-2xl p-4 shadow-lg border border-white/5 flex items-center gap-4 hover:border-[#1DBF73]/30 transition-colors">
                                    <div className="w-14 h-14 bg-white/5 rounded-xl overflow-hidden flex-shrink-0 border border-white/5">
                                        <img src={alt.image || "https://placehold.co/100x100?text=No+Img"} alt={alt.name} className="w-full h-full object-cover opacity-80"/>
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-white text-sm leading-tight">{alt.name}</h4>
                                        <p className="text-gray-500 text-[10px] mt-1 font-medium uppercase tracking-wide">{alt.brand}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="bg-[#1DBF73]/10 text-[#1DBF73] text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 border border-[#1DBF73]/20">
                                                <ShieldCheck size={10} /> {t.safeChoice}
                                            </span>
                                        </div>
                                    </div>
                                    <button className="bg-white/5 text-gray-400 p-2 rounded-full hover:bg-[#1DBF73] hover:text-black transition-colors">
                                        <ArrowRight size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <p className="text-[10px] text-gray-600 mt-6 text-center border-t border-white/5 pt-4">
                            {t.legalAlt}
                        </p>
                    </div>
                )}
                
                <p className="text-center text-[10px] text-gray-700 pb-8 px-4 leading-relaxed mt-4">
                    {t.legalFooter}
                </p>
            </div>

            {/* REPORT MODAL (Dark Theme) */}
            {showReportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
                    <div className="bg-[#121212] rounded-[2rem] w-full max-w-sm p-6 shadow-2xl relative border border-white/10">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg flex items-center gap-2 text-white"><Flag size={20} className="text-red-500"/> Report Issue</h3>
                            <button onClick={() => setShowReportModal(false)} className="bg-white/5 p-2 rounded-full text-white/60 hover:text-white"><X size={20}/></button>
                        </div>
                        
                        {!reportSuccess ? (
                            <div className="space-y-5">
                                <div>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-2 tracking-widest">What's wrong?</label>
                                    <select className="w-full bg-black border border-white/10 rounded-xl p-3.5 text-sm focus:border-[#1DBF73] outline-none text-white appearance-none"
                                        value={reportIssue} onChange={(e) => setReportIssue(e.target.value)}>
                                        <option>Wrong Ingredients</option>
                                        <option>Incorrect Risk Score</option>
                                        <option>Barcode Error</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-2 tracking-widest">Details (Optional)</label>
                                    <textarea className="w-full bg-black border border-white/10 rounded-xl p-3.5 text-sm h-28 focus:border-[#1DBF73] outline-none resize-none text-white placeholder-gray-700"
                                        placeholder="Tell us more..."
                                        value={reportDesc} onChange={(e) => setReportDesc(e.target.value)}
                                    ></textarea>
                                </div>
                                <button onClick={submitReport} disabled={isSubmitting} className="w-full bg-[#1DBF73] text-black font-bold py-3.5 rounded-xl disabled:opacity-50 hover:bg-[#15a362] transition-colors shadow-lg">
                                    {isSubmitting ? 'Submitting...' : 'Submit Report'}
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <div className="w-16 h-16 bg-[#1DBF73]/20 text-[#1DBF73] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#1DBF73]/20">
                                    <CheckCircle size={32} />
                                </div>
                                <h3 className="font-bold text-xl text-white">Report Sent!</h3>
                                <p className="text-gray-500 text-sm mt-1">We will review this shortly.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Result;