import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap, AlertTriangle, ScanLine, Camera } from 'lucide-react'; 
import { getDeviceId } from './utils/device';

const Scanner = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [manualCode, setManualCode] = useState('');
    const [isCameraActive, setIsCameraActive] = useState(true);
    
    // ✅ Added Key to force re-render/restart scanner
    const [scannerKey, setScannerKey] = useState(0);

    const API_URL = import.meta.env.VITE_API_URL;
    const deviceId = getDeviceId();

    useEffect(() => {
        // 🔧 Scanner Configuration
        const scanner = new Html5QrcodeScanner(
            "reader",
            { 
                fps: 10, 
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
                disableFlip: false,
                supportedScanTypes: [0, 1] 
            },
            false
        );

        scanner.render(onScanSuccess, onScanFailure);

        function onScanFailure(error) {
            // Silent failure
        }

        async function onScanSuccess(decodedText, decodedResult) {
            scanner.clear(); 
            setIsCameraActive(false);
            setLoading(true);
            
            if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

            try {
                // ✅ FIX: Added '/barcode/' in URL to match Backend Route
                const response = await axios.get(`${API_URL}/api/products/barcode/${decodedText}?deviceId=${deviceId}`);
                handleSuccess(decodedText, response.data);
            } catch (err) {
                console.error("Scan Error:", err);
                navigate('/result', { state: { product: null, barcode: decodedText } });
            } finally {
                setLoading(false);
            }
        }

        return () => {
            scanner.clear().catch(error => console.error("Scanner clear error", error));
        };
    }, [navigate, API_URL, deviceId, scannerKey]);

    const handleSuccess = (code, responseData) => {
        const productData = responseData.data;

        const historyItem = {
            barcode: code,
            name: productData.name,
            brand: productData.brand,
            status: productData.analysis.status,
            image: productData.image,
            fullData: productData 
        };

        const existing = JSON.parse(localStorage.getItem('safebite_history') || '[]');
        const newHistory = [historyItem, ...existing.filter(i => i.barcode !== code)].slice(0, 5);
        localStorage.setItem('safebite_history', JSON.stringify(newHistory));

        navigate('/result', { 
            state: { 
                product: productData, 
                alternatives: responseData.alternatives,
                barcode: code
            } 
        });
    };

    const handleManualSubmit = async (e) => {
        e.preventDefault();
        if (!manualCode) return;
        
        setLoading(true);
        if (navigator.vibrate) navigator.vibrate(20);

        try {
            // ✅ FIX: Added '/barcode/' in Manual Submit URL too
            const response = await axios.get(`${API_URL}/api/products/barcode/${manualCode}?deviceId=${deviceId}`);
            handleSuccess(manualCode, response.data);
        } catch (err) {
            navigate('/result', { state: { product: null, barcode: manualCode } });
        } finally {
            setLoading(false);
        }
    };

    const handleCameraRefresh = () => {
        if (navigator.vibrate) navigator.vibrate(20);
        setScannerKey(prev => prev + 1); 
    };

    return (
        // 🌑 PREMIUM DARK BACKGROUND
        <div className="fixed inset-0 bg-[#0A0A0A] flex flex-col items-center justify-start overflow-y-auto safe-top safe-bottom">
            
            {/* 🔙 BACK BUTTON (Dark Glass) */}
            <button 
                onClick={() => navigate('/')} 
                className="absolute top-6 left-6 z-50 bg-black/40 backdrop-blur-xl border border-white/10 p-3.5 rounded-full text-white hover:bg-white/10 transition-all active:scale-90 shadow-xl"
            >
                <ArrowLeft size={24} />
            </button>

            {/* 📸 CAMERA REFRESH ICON (Dark Glass) */}
            <button 
                onClick={handleCameraRefresh} 
                className="absolute top-6 right-6 z-50 bg-black/40 backdrop-blur-xl border border-white/10 p-3.5 rounded-full text-white hover:bg-white/10 transition-all active:scale-90 shadow-xl"
            >
                <Camera size={24} />
            </button>

            {/* 📸 SCANNER AREA */}
            <div className="relative w-full max-w-md mt-24 px-4">
                
                {/* Status Text */}
                <div className="text-center mb-8 animate-fade-in-up">
                    <h1 className="text-3xl font-black text-white tracking-tight">Scan Product</h1>
                    <p className="text-gray-400 text-sm mt-2 font-medium">Align the barcode within the frame</p>
                </div>

                {/* Camera Frame (Neon Glow) */}
                <div className="relative rounded-[2rem] overflow-hidden shadow-[0_0_50px_-10px_rgba(29,191,115,0.2)] border border-white/10 bg-gray-900 ring-1 ring-white/5">
                    
                    {/* Loading State Overlay */}
                    {loading && (
                        <div className="absolute inset-0 z-30 bg-[#0A0A0A]/90 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                            <div className="w-16 h-16 border-4 border-[#1DBF73] border-t-transparent rounded-full animate-spin mb-4 shadow-[0_0_20px_rgba(29,191,115,0.4)]"></div>
                            <p className="font-bold animate-pulse tracking-widest text-xs uppercase text-[#1DBF73]">Analysing Purity...</p>
                        </div>
                    )}

                    {/* Laser Animation */}
                    {isCameraActive && !loading && (
                        <div className="absolute inset-0 z-20 pointer-events-none">
                            {/* Corner Markers */}
                            <div className="absolute top-6 left-6 w-10 h-10 border-t-[4px] border-l-[4px] border-[#1DBF73] rounded-tl-2xl shadow-[0_0_10px_#1DBF73]"></div>
                            <div className="absolute top-6 right-6 w-10 h-10 border-t-[4px] border-r-[4px] border-[#1DBF73] rounded-tr-2xl shadow-[0_0_10px_#1DBF73]"></div>
                            <div className="absolute bottom-6 left-6 w-10 h-10 border-b-[4px] border-l-[4px] border-[#1DBF73] rounded-bl-2xl shadow-[0_0_10px_#1DBF73]"></div>
                            <div className="absolute bottom-6 right-6 w-10 h-10 border-b-[4px] border-r-[4px] border-[#1DBF73] rounded-br-2xl shadow-[0_0_10px_#1DBF73]"></div>
                            
                            {/* Moving Laser Line */}
                            <div className="absolute left-0 right-0 h-[2px] bg-[#1DBF73] shadow-[0_0_20px_#1DBF73] animate-[scan_2s_ease-in-out_infinite]"></div>
                        </div>
                    )}
                    
                    {/* The Actual Camera Feed */}
                    <div id="reader" className="w-full h-[380px] bg-black"></div>
                </div>
            </div>

            {/* 👇 MANUAL ENTRY SECTION */}
            <div className="w-full max-w-md px-6 mt-10 pb-32 animate-fade-in-up" style={{animationDelay: '0.1s'}}>
                
                <div className="flex items-center gap-4 mb-6">
                    <div className="h-px bg-white/10 flex-1"></div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em]">Manual Entry</span>
                    <div className="h-px bg-white/10 flex-1"></div>
                </div>

                <form onSubmit={handleManualSubmit} className="relative group">
                    <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
                        <ScanLine size={20} className="text-gray-500 group-focus-within:text-[#1DBF73] transition-colors" />
                    </div>
                    
                    <input 
                        type="text" 
                        inputMode="numeric" 
                        pattern="[0-9]*"
                        placeholder="Type barcode digits..." 
                        className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-14 py-5 text-white placeholder-gray-600 outline-none focus:border-[#1DBF73]/50 focus:bg-white/10 transition-all font-mono tracking-widest text-lg shadow-inner"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                    />
                    
                    <button 
                        type="submit" 
                        disabled={!manualCode}
                        className="absolute right-2.5 top-2.5 bottom-2.5 aspect-square bg-[#1DBF73] disabled:bg-white/5 text-black disabled:text-gray-600 rounded-xl flex items-center justify-center transition-all active:scale-95 hover:bg-[#15a362] shadow-lg disabled:shadow-none"
                    >
                        <Zap size={22} fill="currentColor" />
                    </button>
                </form>

                <div className="mt-8 flex justify-center">
                    <div className="flex items-center gap-2.5 text-gray-400 text-xs bg-white/5 px-5 py-2.5 rounded-full border border-white/5 backdrop-blur-md">
                        <AlertTriangle size={14} className="text-[#1DBF73]" />
                        <span className="font-medium">Ensure adequate lighting</span>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes scan {
                    0% { top: 10%; opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { top: 90%; opacity: 0; }
                }
                #reader video {
                    object-fit: cover;
                    border-radius: 1.5rem;
                }
                #reader select {
                    background: #111;
                    color: white;
                    padding: 8px;
                    border: 1px solid #333;
                    border-radius: 8px;
                    margin-bottom: 10px;
                    font-size: 14px;
                    max-width: 90%;
                    outline: none;
                }
                #reader a {
                    color: #1DBF73 !important;
                    font-weight: bold;
                    text-decoration: none;
                }
            `}</style>
        </div>
    );
};

export default Scanner;