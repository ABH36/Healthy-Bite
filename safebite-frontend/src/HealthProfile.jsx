import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, User, Activity, AlertCircle, Save, Check } from 'lucide-react';
import { getDeviceId } from './utils/device'; 

const HealthProfile = () => {
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;
    const deviceId = getDeviceId();

    const [formData, setFormData] = useState({
        name: '',
        age: '', 
        gender: 'Male',
        dietType: 'No Preference', // ✅ Added: Needed for Non-Veg Logic
        conditions: [],
        allergens: []
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // ✅ NEW: Secret Tap Counter for Admin
    const [secretTaps, setSecretTaps] = useState(0);

    const conditionsList = ['Diabetes', 'Hypertension', 'Heart Disease', 'Kidney Issue', 'High Cholesterol'];
    const allergensList = ['Peanuts', 'Dairy', 'Gluten', 'Soy', 'Shellfish'];

    // 1. Fetch Existing Profile
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await axios.get(`${API_URL}/api/user/${deviceId}`);
                const data = res.data.data;
                setFormData({
                    name: data.name || '',
                    age: data.healthProfile?.age || '',
                    gender: data.healthProfile?.gender || 'Male',
                    dietType: data.healthProfile?.dietType || 'No Preference', // ✅ Load Diet Preference
                    conditions: data.healthProfile?.conditions || [],
                    allergens: data.healthProfile?.allergens || []
                });
            } catch (error) {
                console.error("Error fetching profile", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [deviceId, API_URL]);

    // Handle Checkbox Changes
    const toggleSelection = (listType, item) => {
        setFormData(prev => {
            const list = prev[listType];
            if (list.includes(item)) {
                return { ...prev, [listType]: list.filter(i => i !== item) }; 
            } else {
                return { ...prev, [listType]: [...list, item] }; 
            }
        });
    };

    // ✅ NEW: Handle Secret Admin Tap (5 Taps = Admin Access)
    const handleSecretAdmin = () => {
        const newCount = secretTaps + 1;
        if (newCount >= 5) {
            if (confirm("🔐 Enter Admin Panel?")) {
                navigate('/admin');
            }
            setSecretTaps(0);
        } else {
            setSecretTaps(newCount);
        }
    };

    // Handle Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await axios.put(`${API_URL}/api/user/update`, {
                deviceId,
                ...formData,
                age: Number(formData.age) 
            });
            alert("Health Profile Saved!");
            navigate('/');
        } catch (error) {
            alert("Failed to save profile");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#1DBF73] border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    return (
        // 🌑 PREMIUM DARK CONTAINER
        <div className="w-full bg-[#0A0A0A] min-h-full pt-24 px-4 pb-32 relative">
            
            {/* Ambient Background Glow */}
            <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#1DBF73]/5 to-transparent pointer-events-none"></div>

            {/* Header (Glass Fixed) */}
            <div className="fixed top-0 left-0 right-0 z-30 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 safe-top">
                <div className="bg-transparent p-4 flex items-center gap-4 max-w-md mx-auto">
                    <button onClick={() => navigate('/')} className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all active:scale-90 border border-white/5">
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="text-xl font-black text-white tracking-tight">Health Profile</h1>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-6 relative z-10">
                
                {/* Basic Info Card */}
                <div className="bg-[#121212] p-6 rounded-[2rem] shadow-xl border border-white/5">
                    
                    {/* 👇 SECRET CLICK HERE: 5 Times Tap on "Basic Details" */}
                    <div 
                        onClick={handleSecretAdmin}
                        className="flex items-center gap-3 text-blue-400 font-bold mb-6 cursor-pointer select-none active:scale-95 transition-transform"
                    >
                        <div className="bg-blue-500/10 p-2 rounded-lg">
                            <User size={20} />
                        </div>
                        <h2 className="text-lg tracking-wide">Basic Details</h2>
                    </div>
                    
                    <div className="space-y-5">
                        <div>
                            <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest ml-1 mb-1.5 block">Name</label>
                            <input 
                                type="text" 
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                className="w-full p-4 bg-black border border-white/10 rounded-2xl text-white outline-none focus:border-blue-500/50 focus:bg-white/5 transition-all placeholder-gray-700"
                                placeholder="Enter your name"
                            />
                        </div>

                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest ml-1 mb-1.5 block">Age</label>
                                <input 
                                    type="number" 
                                    value={formData.age}
                                    onChange={(e) => setFormData({...formData, age: e.target.value})}
                                    className="w-full p-4 bg-black border border-white/10 rounded-2xl text-white outline-none focus:border-blue-500/50 focus:bg-white/5 transition-all placeholder-gray-700"
                                    placeholder="25"
                                />
                            </div>
                            <div className="flex-1">
                                <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest ml-1 mb-1.5 block">Gender</label>
                                <div className="relative">
                                    <select 
                                        value={formData.gender}
                                        onChange={(e) => setFormData({...formData, gender: e.target.value})}
                                        className="w-full p-4 bg-black border border-white/10 rounded-2xl text-white outline-none focus:border-blue-500/50 focus:bg-white/5 transition-all appearance-none"
                                    >
                                        <option className="bg-[#121212] text-white">Male</option>
                                        <option className="bg-[#121212] text-white">Female</option>
                                        <option className="bg-[#121212] text-white">Other</option>
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">▼</div>
                                </div>
                            </div>
                        </div>

                        {/* ✅ NEW: Diet Preference Dropdown */}
                        <div>
                            <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest ml-1 mb-1.5 block">Diet Preference</label>
                            <div className="relative">
                                <select 
                                    value={formData.dietType}
                                    onChange={(e) => setFormData({...formData, dietType: e.target.value})}
                                    className="w-full p-4 bg-black border border-white/10 rounded-2xl text-white outline-none focus:border-green-500/50 focus:bg-white/5 transition-all appearance-none"
                                >
                                    <option className="bg-[#121212] text-white" value="No Preference">No Preference</option>
                                    <option className="bg-[#121212] text-white" value="Vegetarian">Pure Vegetarian</option>
                                    <option className="bg-[#121212] text-white" value="Jain">Jain (No Onion/Garlic/Root Veg)</option>
                                    <option className="bg-[#121212] text-white" value="Vegan">Vegan (No Dairy)</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">▼</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Conditions Card */}
                <div className="bg-[#121212] p-6 rounded-[2rem] shadow-xl border border-white/5">
                    <div className="flex items-center gap-3 text-red-400 font-bold mb-6">
                        <div className="bg-red-500/10 p-2 rounded-lg">
                            <Activity size={20} />
                        </div>
                        <h2 className="text-lg tracking-wide">Health Conditions</h2>
                    </div>
                    <div className="space-y-3">
                        {conditionsList.map(item => {
                            const isSelected = formData.conditions.includes(item);
                            return (
                                <label key={item} 
                                    className={`flex items-center gap-4 p-4 border rounded-2xl cursor-pointer transition-all duration-300 ${
                                        isSelected 
                                        ? 'bg-red-500/10 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]' 
                                        : 'bg-black/40 border-white/5 hover:bg-white/5'
                                    }`}
                                >
                                    <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                                        isSelected ? 'bg-red-500 border-red-500' : 'border-gray-600'
                                    }`}>
                                        {isSelected && <Check size={14} className="text-black stroke-[4]" />}
                                    </div>
                                    <input 
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleSelection('conditions', item)}
                                        className="hidden"
                                    />
                                    <span className={`font-medium ${isSelected ? 'text-white' : 'text-gray-400'}`}>{item}</span>
                                </label>
                            );
                        })}
                    </div>
                </div>

                {/* Allergens Card */}
                <div className="bg-[#121212] p-6 rounded-[2rem] shadow-xl border border-white/5">
                    <div className="flex items-center gap-3 text-orange-400 font-bold mb-6">
                        <div className="bg-orange-500/10 p-2 rounded-lg">
                            <AlertCircle size={20} />
                        </div>
                        <h2 className="text-lg tracking-wide">Allergies</h2>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {allergensList.map(item => {
                             const isSelected = formData.allergens.includes(item);
                             return (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => toggleSelection('allergens', item)}
                                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all border ${
                                        isSelected 
                                        ? 'bg-orange-500/20 text-orange-400 border-orange-500/50 shadow-[0_0_10px_rgba(249,115,22,0.2)]' 
                                        : 'bg-black/40 text-gray-500 border-white/5 hover:border-white/10'
                                    }`}
                                >
                                    {item}
                                </button>
                             );
                        })}
                    </div>
                </div>

                {/* Save Button */}
                <button 
                    type="submit" 
                    disabled={saving}
                    className="w-full bg-[#1DBF73] text-black py-4 rounded-2xl font-black text-lg hover:bg-[#15a362] transition-all shadow-[0_0_30px_rgba(29,191,115,0.3)] flex justify-center items-center gap-3 active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                >
                    {saving ? <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : <Save size={22} />}
                    {saving ? "Saving..." : "Save Profile"}
                </button>

            </form>
        </div>
    );
};

export default HealthProfile;