import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap, AlertTriangle, ScanLine, Camera, WifiOff, RefreshCw } from 'lucide-react'; 
import { getDeviceId } from './utils/device';

const Scanner = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [manualCode, setManualCode] = useState('');
    const [isCameraActive, setIsCameraActive] = useState(true);
    const [error, setError] = useState(null); // { type: 'network'|'notfound'|'server', msg: '' }
    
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
            setError(null); // Clear previous errors
            
            if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

            try {
                const response = await axios.get(`${API_URL}/api/products/barcode/${decodedText}?deviceId=${deviceId}`, {
                    timeout: 10000 // 10s timeout
                });
                handleSuccess(decodedText, response.data);
            } catch (err) {
                console.error("Scan Error:", err);
                if (!err.response) {
                    // Network error (offline, timeout)
                    setError({ type: 'network', msg: 'No internet connection. Check your network and try again.' });
                } else if (err.response.status === 404) {
                    setError({ type: 'notfound', msg: 'Product not found in database. Try manual entry or scan another product.' });
                } else if (err.response.status === 429) {
                    setError({ type: 'server', msg: 'Too many requests. Please wait a moment before scanning again.' });
                } else {
                    setError({ type: 'server', msg: 'Server error. Please try again in a moment.' });
                }
                setIsCameraActive(false);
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
        setError(null);
        if (navigator.vibrate) navigator.vibrate(20);

        try {
            const response = await axios.get(`${API_URL}/api/products/barcode/${manualCode}?deviceId=${deviceId}`, {
                timeout: 10000
            });
            handleSuccess(manualCode, response.data);
        } catch (err) {
            if (!err.response) {
                setError({ type: 'network', msg: 'No internet connection. Check your network and try again.' });
            } else if (err.response.status === 404) {
                setError({ type: 'notfound', msg: `Barcode "${manualCode}" not found. Please check the number and try again.` });
            } else {
                setError({ type: 'server', msg: 'Server error. Please try again.' });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRetry = () => {
        setError(null);
        setIsCameraActive(true);
        setScannerKey(prev => prev + 1);
    };

    const handleCameraRefresh = () => {
        if (navigator.vibrate) navigator.vibrate(20);
        setScannerKey(prev => prev + 1); 
    };

    return (
        // 🌑 PREMIUM DARK BACKGROUND
        <div className="fixed inset-0 bg-[#0A0A0A] flex flex-col items-center justify-start overflow-y-auto safe-top safe-bottom">
            
            {/* 🔙 BACK BUTTON (Hyper Compact) */}
            <button 
                onClick={() => navigate('/')} 
                className="absolute top-4 left-4 z-50 bg-black/40 backdrop-blur-xl border border-white/5 p-2 rounded-lg text-white active:scale-90"
            >
                <ArrowLeft size={18} />
            </button>

            {/* 📸 CAMERA REFRESH (Hyper Compact) */}
            <button 
                onClick={handleCameraRefresh} 
                className="absolute top-4 right-4 z-50 bg-black/40 backdrop-blur-xl border border-white/5 p-2 rounded-lg text-white active:scale-90"
            >
                <Camera size={18} />
            </button>

            {/* 📸 SCANNER AREA (Hyper Compact) */}
            <div className="relative w-full max-w-md mt-16 px-4">
                
                {/* Status Text */}
                <div className="text-center mb-4 animate-fade-in-up">
                    <h1 className="text-2xl font-black text-white tracking-tighter">Scan Product</h1>
                    <p className="text-gray-500 text-[11px] mt-1 font-medium tracking-tight">Align barcode in frame</p>
                </div>

                {/* Camera Frame (Hyper Compact) */}
                <div className="relative rounded-xl overflow-hidden border border-white/5 bg-gray-900">
                    
                    {/* Loading State Overlay */}
                    {loading && (
                        <div className="absolute inset-0 z-30 bg-[#0A0A0A]/90 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                            <div className="w-12 h-12 border-4 border-[#1DBF73] border-t-transparent rounded-full animate-spin mb-3"></div>
                            <p className="font-bold animate-pulse tracking-widest text-[10px] uppercase text-[#1DBF73]">Analysing...</p>
                        </div>
                    )}

                    {/* Error State Overlay */}
                    {error && !loading && (
                        <div className="absolute inset-0 z-30 bg-[#0A0A0A]/95 backdrop-blur-sm flex flex-col items-center justify-center text-white p-4">
                            <div className={`p-3 rounded-xl mb-3 ${
                                error.type === 'network' ? 'bg-yellow-500/20 text-yellow-400' :
                                error.type === 'notfound' ? 'bg-blue-500/20 text-blue-400' :
                                'bg-red-500/20 text-red-400'
                            }`}>
                                {error.type === 'network' ? <WifiOff size={24} /> : <AlertTriangle size={24} />}
                            </div>
                            <p className="font-bold text-xs text-center mb-1">
                                {error.type === 'network' ? 'No Connection' :
                                 error.type === 'notfound' ? 'Not Found' : 'Failed'}
                            </p>
                            <p className="text-[10px] text-gray-500 text-center leading-tight mb-4 max-w-[180px]">
                                {error.msg}
                            </p>
                            <button
                                onClick={handleRetry}
                                className="flex items-center gap-2 bg-[#1DBF73] text-black font-bold px-4 py-2 rounded-lg text-xs active:scale-95"
                            >
                                <RefreshCw size={14} /> Retry
                            </button>
                        </div>
                    )}

                    {/* Laser Animation */}
                    {isCameraActive && !loading && (
                        <div className="absolute inset-0 z-20 pointer-events-none">
                            {/* Corner Markers */}
                            <div className="absolute top-4 left-4 w-8 h-8 border-t-[3px] border-l-[3px] border-[#1DBF73] rounded-tl-lg"></div>
                            <div className="absolute top-4 right-4 w-8 h-8 border-t-[3px] border-r-[3px] border-[#1DBF73] rounded-tr-lg"></div>
                            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-[3px] border-l-[3px] border-[#1DBF73] rounded-bl-lg"></div>
                            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-[3px] border-r-[3px] border-[#1DBF73] rounded-br-lg"></div>
                            
                            <div className="absolute left-0 right-0 h-[2px] bg-[#1DBF73]/60 shadow-[0_0_15px_#1DBF73] animate-[scan_2.5s_ease-in-out_infinite]"></div>
                        </div>
                    )}
                    
                    <div id="reader" className="w-full h-[300px] bg-black"></div>
                </div>
            </div>

            {/* 👇 MANUAL ENTRY (Hyper Compact) */}
            <div className="w-full max-w-md px-4 mt-6 pb-20 animate-fade-in-up">
                
                <div className="flex items-center gap-3 mb-4">
                    <div className="h-px bg-white/5 flex-1"></div>
                    <span className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">Manual</span>
                    <div className="h-px bg-white/5 flex-1"></div>
                </div>

                <form onSubmit={handleManualSubmit} className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                        <ScanLine size={18} className="text-gray-600" />
                    </div>
                    
                    <input 
                        type="text" 
                        inputMode="numeric" 
                        pattern="[0-9]*"
                        placeholder="Type barcode..." 
                        className="w-full bg-white/5 border border-white/5 rounded-xl pl-12 pr-12 py-3 text-white placeholder-gray-800 outline-none transition-all font-mono tracking-tight text-base shadow-inner"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                    />
                    
                    <button 
                        type="submit" 
                        disabled={!manualCode}
                        className="absolute right-2 top-2 bottom-2 aspect-square bg-[#1DBF73] disabled:bg-white/5 text-black disabled:text-gray-800 rounded-lg flex items-center justify-center active:scale-95"
                    >
                        <Zap size={18} fill="currentColor" />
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