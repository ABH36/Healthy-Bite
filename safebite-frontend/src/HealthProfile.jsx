import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from './utils/api';
import { ArrowLeft, User, Activity, AlertCircle, Save, Check } from 'lucide-react';
import { clearSavedVerdicts } from './utils/device'; 

const HealthProfile = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: '',
        age: '', 
        gender: 'Male',
        dietType: 'No Preference', // ✅ Added: Needed for Non-Veg Logic
        watch: [],
        allergens: []
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // ✅ NEW: Secret Tap Counter for Admin
    const [secretTaps, setSecretTaps] = useState(0);

    const watchOptions = ['Sugar', 'Salt', 'Saturated fat', 'Phosphate and potassium additives'];
    const allergensList = ['Peanuts', 'Tree Nuts', 'Dairy', 'Gluten', 'Soy', 'Eggs', 'Fish', 'Shellfish', 'Sesame', 'Mustard', 'Sulphites'];

    // 1. Fetch Existing Profile
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get(`/api/user/me`);
                const data = res.data.data;
                setFormData({
                    name: data.name || '',
                    age: data.healthProfile?.age || '',
                    gender: data.healthProfile?.gender || 'Male',
                    dietType: data.healthProfile?.dietType || 'No Preference', // ✅ Load Diet Preference
                    watch: data.healthProfile?.watch || [],
                    allergens: data.healthProfile?.allergens || []
                });
            } catch (error) {
                console.error("Error fetching profile", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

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
            await api.put(`/api/user/update`, {
                ...formData,
                age: Number(formData.age) 
            });
            clearSavedVerdicts();
            alert("Health Profile Saved!");
            navigate('/');
        } catch {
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
        // 🌑 HYPER COMPACT DARK CONTAINER
        <div className="w-full bg-[#0A0A0A] min-h-full pt-16 px-3 pb-24 relative">
            
            {/* Ambient Background Glow */}
            <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#1DBF73]/5 to-transparent pointer-events-none"></div>

            {/* Header (Hyper Compact) */}
            <div className="fixed top-0 left-0 right-0 z-30 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 safe-top">
                <div className="bg-transparent p-3 flex items-center gap-3 max-w-md mx-auto">
                    <button onClick={() => navigate('/')} className="p-2 rounded-lg bg-white/5 text-white active:scale-90 border border-white/5">
                        <ArrowLeft size={18} />
                    </button>
                    <h1 className="text-lg font-black text-white tracking-tighter">Health Profile</h1>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-3 relative z-10">
                
                {/* Basic Info Card (Hyper Compact) */}
                <div className="bg-[#121212] p-3.5 rounded-xl shadow-xl border border-white/5">
                    
                    <div 
                        onClick={handleSecretAdmin}
                        className="flex items-center gap-2 text-blue-400 font-bold mb-3 cursor-pointer select-none active:scale-95 transition-transform"
                    >
                        <div className="bg-blue-500/10 p-1.5 rounded-lg">
                            <User size={16} />
                        </div>
                        <h2 className="text-base tracking-tight">Basic Details</h2>
                    </div>
                    
                    <div className="space-y-3">
                        <div>
                            <label className="text-[9px] text-gray-600 font-bold uppercase tracking-widest ml-1 mb-1 block">Name</label>
                            <input 
                                type="text" 
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                className="w-full p-2.5 bg-black border border-white/10 rounded-xl text-white text-sm outline-none transition-all placeholder-gray-800"
                                placeholder="Enter name"
                            />
                        </div>

                        <div className="flex gap-2.5">
                            <div className="flex-1">
                                <label className="text-[9px] text-gray-600 font-bold uppercase tracking-widest ml-1 mb-1 block">Age</label>
                                <input 
                                    type="number" 
                                    value={formData.age}
                                    onChange={(e) => setFormData({...formData, age: e.target.value})}
                                    className="w-full p-2.5 bg-black border border-white/10 rounded-xl text-white text-sm outline-none transition-all placeholder-gray-800"
                                    placeholder="25"
                                />
                            </div>
                            <div className="flex-1">
                                <label className="text-[9px] text-gray-600 font-bold uppercase tracking-widest ml-1 mb-1 block">Gender</label>
                                <div className="relative">
                                    <select 
                                        value={formData.gender}
                                        onChange={(e) => setFormData({...formData, gender: e.target.value})}
                                        className="w-full p-2.5 bg-black border border-white/10 rounded-xl text-white text-sm outline-none appearance-none"
                                    >
                                        <option className="bg-[#121212] text-white">Male</option>
                                        <option className="bg-[#121212] text-white">Female</option>
                                        <option className="bg-[#121212] text-white">Other</option>
                                    </select>
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600 text-[10px]">▼</div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="text-[9px] text-gray-600 font-bold uppercase tracking-widest ml-1 mb-1 block">Diet Preference</label>
                            <div className="relative">
                                <select 
                                    value={formData.dietType}
                                    onChange={(e) => setFormData({...formData, dietType: e.target.value})}
                                    className="w-full p-2.5 bg-black border border-white/10 rounded-xl text-white text-sm outline-none appearance-none"
                                >
                                    <option className="bg-[#121212] text-white" value="No Preference">No Preference</option>
                                    <option className="bg-[#121212] text-white" value="Vegetarian">Vegetarian (no egg)</option>
                                    <option className="bg-[#121212] text-white" value="Eggetarian">Vegetarian + egg</option>
                                    <option className="bg-[#121212] text-white" value="Jain">Jain</option>
                                    <option className="bg-[#121212] text-white" value="Vegan">Vegan</option>
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600 text-[10px]">▼</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Conditions Card (Hyper Compact) */}
                <div className="bg-[#121212] p-3.5 rounded-xl shadow-xl border border-white/5">
                    <div className="flex items-center gap-2 text-red-400 font-bold mb-3">
                        <div className="bg-red-500/10 p-1.5 rounded-lg">
                            <Activity size={16} />
                        </div>
                        <h2 className="text-base tracking-tight">What do you want to limit?</h2>
                    </div>
                    <div className="space-y-2">
                        {watchOptions.map(item => {
                            const isSelected = formData.watch.includes(item);
                            return (
                                <label key={item} 
                                    className={`flex items-center gap-3 p-2.5 border rounded-xl cursor-pointer transition-all ${
                                        isSelected 
                                        ? 'bg-red-500/5 border-red-500/30' 
                                        : 'bg-black/40 border-white/5'
                                    }`}
                                >
                                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                                        isSelected ? 'bg-red-500 border-red-500' : 'border-gray-700'
                                    }`}>
                                        {isSelected && <Check size={12} className="text-black stroke-[4]" />}
                                    </div>
                                    <input 
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleSelection('watch', item)}
                                        className="hidden"
                                    />
                                    <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-gray-200'}`}>{item}</span>
                                </label>
                            );
                        })}
                    </div>
                </div>

                {/* Allergens Card (Hyper Compact) */}
                <div className="bg-[#121212] p-3.5 rounded-xl shadow-xl border border-white/5">
                    <div className="flex items-center gap-2 text-orange-400 font-bold mb-3">
                        <div className="bg-orange-500/10 p-1.5 rounded-lg">
                            <AlertCircle size={16} />
                        </div>
                        <h2 className="text-base tracking-tight">Allergies</h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {allergensList.map(item => {
                             const isSelected = formData.allergens.includes(item);
                             return (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => toggleSelection('allergens', item)}
                                    className={`px-3.5 py-2 rounded-lg text-[11px] font-black uppercase transition-all border ${
                                        isSelected 
                                        ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' 
                                        : 'bg-black/40 text-gray-200 border-white/20'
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
                    className="w-full bg-[#1DBF73] text-black py-3 rounded-xl font-black text-base transition-all shadow-lg flex justify-center items-center gap-2 active:scale-95 disabled:opacity-50"
                >
                    {saving ? <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : <Save size={18} />}
                    {saving ? "Saving..." : "Save Profile"}
                </button>

            </form>
        </div>
    );
};

export default HealthProfile;