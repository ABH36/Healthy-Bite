import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Activity, TrendingUp, AlertCircle, ShieldCheck, Calendar, PieChart } from 'lucide-react';
import { getDeviceId } from './utils/device';
import { getLanguage } from './utils/lang';

const Dashboard = () => {
    const navigate = useNavigate();
    const deviceId = getDeviceId();
    const API_URL = import.meta.env.VITE_API_URL;
    const lang = getLanguage();

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await axios.get(`${API_URL}/api/user/${deviceId}`);
                const user = response.data.data;
                processStats(user.dailyLog);
            } catch (err) {
                console.error("Dashboard Fetch Error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, [API_URL, deviceId]);

    const processStats = (logs) => {
        // Get last 7 days
        const last7Days = logs.slice(-7);
        
        let totalScans = 0;
        let safeCount = 0;
        let modCount = 0;
        let dangerCount = 0;
        let totalPoison = 0;

        last7Days.forEach(day => {
            totalPoison += day.totalPoisonScore;
            day.products.forEach(p => {
                totalScans++;
                if (p.riskScore < 30) safeCount++;
                else if (p.riskScore < 70) modCount++;
                else dangerCount++;
            });
        });

        setStats({
            last7Days,
            totalScans,
            safeCount,
            modCount,
            dangerCount,
            avgPoison: totalScans > 0 ? (totalPoison / last7Days.length).toFixed(0) : 0,
            dangerPercent: totalScans > 0 ? ((dangerCount / totalScans) * 100).toFixed(0) : 0,
            userProfile: logs.userProfile || null // Pass through if available
        });
    };

    const getPersonalInsight = () => {
        if (!stats) return null;
        
        // Find products with high risk that match user conditions
        let riskTriggers = [];
        stats.last7Days.forEach(day => {
            day.products.forEach(p => {
                if (p.riskScore > 50) riskTriggers.push(p.name);
            });
        });

        if (riskTriggers.length > 3) {
            return `You've consumed ${riskTriggers.length} high-risk items this week. Consider switching to recommended alternatives.`;
        }
        
        return "You're maintaining a good balance! Keep scanning to stay safe.";
    };

    if (loading) {
        return (
            <div className="fixed inset-0 bg-[#0A0A0A] flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-brand-green border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!stats) return null;

    return (
        <div className="fixed inset-0 bg-[#0A0A0A] flex flex-col overflow-y-auto safe-top pb-32">
            
            {/* Header (Hyper Compact) */}
            <div className="p-3 flex items-center justify-between sticky top-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 safe-top">
                <button onClick={() => navigate(-1)} className="bg-white/5 border border-white/5 p-2 rounded-lg text-white active:scale-90 transition-all">
                    <ArrowLeft size={18} />
                </button>
                <h1 className="text-white font-black uppercase tracking-tighter text-xs">Health Dashboard</h1>
                <div className="w-8"></div>
            </div>

            <div className="p-3.5 space-y-3">
                
                {/* 1. HERO STATS (Hyper Compact) */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/5 border border-white/5 p-3 rounded-xl shadow-lg">
                        <Activity className="text-brand-green mb-1.5" size={18} />
                        <p className="text-2xl font-black text-white">{stats.totalScans}</p>
                        <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">Total Scans</p>
                    </div>
                    <div className="bg-white/5 border border-white/5 p-3 rounded-xl shadow-lg">
                        <TrendingUp className="text-orange-500 mb-1.5" size={18} />
                        <p className="text-2xl font-black text-white">{stats.avgPoison}</p>
                        <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">Avg. Toxicity</p>
                    </div>
                </div>

                {/* 2. WEEKLY TREND (Hyper Compact Chart) */}
                <div className="bg-white/5 border border-white/5 p-4 rounded-xl shadow-lg">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-white font-bold text-xs flex items-center gap-2 uppercase tracking-tighter">
                            <Calendar size={14} className="text-brand-green" /> Weekly Trend
                        </h3>
                    </div>
                    <div className="flex items-end justify-between h-24 gap-1.5 px-1">
                        {stats.last7Days.map((day, i) => {
                            const height = Math.min((day.totalPoisonScore / 150) * 100, 100);
                            return (
                                <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                                    <div 
                                        className={`w-full rounded-t-md transition-all duration-500 ${day.totalPoisonScore > 100 ? 'bg-red-500' : 'bg-brand-green/50'}`}
                                        style={{ height: `${height}%` }}
                                    ></div>
                                    <span className="text-[7px] text-gray-600 font-bold">{day.date.split('-')[2]}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* 3. RISK DISTRIBUTION (Hyper Compact) */}
                <div className="bg-white/5 border border-white/5 p-4 rounded-xl shadow-lg">
                    <h3 className="text-white font-bold text-xs flex items-center gap-2 mb-4 uppercase tracking-tighter">
                        <PieChart size={14} className="text-indigo-400" /> Food Composition
                    </h3>
                    
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <div className="flex justify-between text-[9px] font-black uppercase tracking-tighter text-gray-500">
                                <span>High Risk</span>
                                <span className="text-red-400">{stats.dangerPercent}%</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-red-500 h-full rounded-full" style={{ width: `${stats.dangerPercent}%` }}></div>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <div className="flex justify-between text-[9px] font-black uppercase tracking-tighter text-gray-500">
                                <span>Safe</span>
                                <span className="text-brand-green">{(stats.totalScans > 0 ? (stats.safeCount / stats.totalScans * 100).toFixed(0) : 0)}%</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-brand-green h-full rounded-full" style={{ width: `${(stats.totalScans > 0 ? (stats.safeCount / stats.totalScans * 100) : 0)}%` }}></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. HEALTH INSIGHT CARD (Hyper Compact) */}
                <div className={`p-3.5 rounded-xl border animate-fade-in-up ${stats.dangerPercent > 50 ? 'bg-red-900/10 border-red-500/20' : 'bg-brand-green/5 border-brand-green/20'}`}>
                    <div className="flex gap-3 items-center">
                        <div className={`p-2 rounded-lg ${stats.dangerPercent > 50 ? 'bg-red-500/20 text-red-400' : 'bg-brand-green/20 text-brand-green'}`}>
                            {stats.dangerPercent > 50 ? <AlertCircle size={18} /> : <ShieldCheck size={18} />}
                        </div>
                        <div>
                            <h4 className="text-white font-bold text-xs uppercase tracking-tight">
                                {stats.dangerPercent > 50 ? "Health Warning" : "SafeBite Insight"}
                            </h4>
                            <p className="text-gray-400 text-[10px] mt-0.5 leading-tight italic">
                                "{getPersonalInsight()}"
                            </p>
                        </div>
                    </div>
                </div>

            </div>

        </div>
    );
};

export default Dashboard;
