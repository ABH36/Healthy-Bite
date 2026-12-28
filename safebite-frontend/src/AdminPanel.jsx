import React, { useEffect, useState } from 'react';
import api from './utils/api';
import { useNavigate } from 'react-router-dom';
import { 
    ArrowLeft, ShieldAlert, CheckCircle, XCircle, Bell, Trash2, 
    Lightbulb, Database, Server, Package, Plus, Activity, AlertTriangle
} from 'lucide-react'; 
import { getDeviceId } from './utils/device';

const EMPTY_PRODUCT = { barcode: '', name: '', brand: '', ingredients: '', isDrink: false, nutrition: { sugars: '', saturates: '', salt: '' } };
const NUTRITION_FIELDS = { sugars: 'Sugar (g)', saturates: 'Saturated fat (g)', salt: 'Salt (g)' };

const AdminPanel = () => {
    const navigate = useNavigate();
    
    // 🔒 SECURITY STATE
    const [token, setToken] = useState(sessionStorage.getItem('sb_admin_jwt') || '');
    const [loading, setLoading] = useState(false);
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [cooldown, setCooldown] = useState(false); 

    // DATA STATE
    const [stats, setStats] = useState(null);
    const [reports, setReports] = useState([]);
    const [labels, setLabels] = useState([]);
    const [ai, setAi] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [backups, setBackups] = useState([]); 
    const [activeTab, setActiveTab] = useState('inventory'); 

    // FORMS STATE
    const [newAlert, setNewAlert] = useState({
        title: '', message: '', level: 'info', expiryHours: 24, isNational: true, city: ''
    });

    const [card, setCard] = useState({ 
        title: '', poisonName: '', damage: '', tip: '', type: 'did_you_know', language: 'en' 
    });

    // 📦 NEW PRODUCT STATE
    const [newProduct, setNewProduct] = useState(EMPTY_PRODUCT);

    // 🛡️ CONFIG
    const getConfig = (t) => ({ 
        headers: { 
            Authorization: `Bearer ${t || token}`
        } 
    });

    // FETCH DATA
    const fetchAdminData = async (t) => {
        try {
            const config = getConfig(t);
            const statsRes = await api.get(`/api/admin/stats`, config);
            setStats(statsRes.data.stats);

            const reportsRes = await api.get(`/api/admin/reports`, config);
            setReports(reportsRes.data.data || []);

            const labelsRes = await api.get(`/api/admin/labels`, config);
            setLabels(labelsRes.data.data);
            setAi(labelsRes.data.ai);

            const alertsRes = await api.get(`/api/admin/alerts-history`, config);
            setAlerts(alertsRes.data?.data || []);
            
            setLoading(false);
        } catch (error) {
            console.error("Access Denied", error);
            if (error.response?.status === 401) {
                sessionStorage.removeItem('sb_admin_jwt');
                setToken('');
                setLoginError('Please log in again.');
            } else {
                alert('Could not load admin data. Please try again.');
            }
            setLoading(false);
        }
    };

    // Reuse the session of this browser tab, if there is one
    useEffect(() => {
        if (!token) return;
        setLoading(true);
        fetchAdminData(token);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setLoginError('');
        try {
            const res = await api.post('/api/admin/login', { password, deviceId: getDeviceId() });
            sessionStorage.setItem('sb_admin_jwt', res.data.token);
            setToken(res.data.token);
            setPassword('');
            await fetchAdminData(res.data.token);
        } catch (err) {
            setLoginError(err.response?.data?.message || 'Could not reach the server.');
            setLoading(false);
        }
    };

    // 💾 BACKUP LOGIC
    const fetchBackups = async () => {
        try {
            const res = await api.get(`/api/backup/list`, getConfig());
            setBackups(res.data.data);
        } catch (e) { console.error("Backup fetch error", e); }
    };

    const handleBackup = async () => {
        if (cooldown) return;
        setCooldown(true);
        try {
            const res = await api.get(`/api/backup/now`, getConfig());
            alert(`✅ ${res.data.message}\nFile: ${res.data.file}`);
            fetchBackups();
        } catch { alert("Backup Failed"); }
        setTimeout(() => setCooldown(false), 2000);
    };

    // Load backups when System tab opens
    useEffect(() => {
        if (activeTab === 'system') fetchBackups();
    }, [activeTab]);


    // --- ACTIONS ---

    // 🔥 HANDLE ADD PRODUCT
    const handleAddProduct = async (e) => {
        e.preventDefault();
        if (cooldown) return;
        setCooldown(true);
        try {
            await api.post(`/api/products`, newProduct, getConfig());
            alert(`✅ Product Added: ${newProduct.name}`);
            setNewProduct(EMPTY_PRODUCT);
            fetchAdminData(token);
        } catch (error) {
            console.error("Add Product Error:", error);
            alert(error.response?.data?.message || "Failed to add product.");
        }
        setTimeout(() => setCooldown(false), 1000);
    };

    // Opens the label in the product form. It is only added after the admin has checked it.
    const openLabel = ({ barcode, name, brand, ingredientsText, nutrition, isDrink }) => {
        const shown = Object.fromEntries(Object.keys(EMPTY_PRODUCT.nutrition).map(key => [key, nutrition?.[key] ?? '']));
        setNewProduct({ barcode, name, brand, ingredients: ingredientsText, nutrition: shown, isDrink });
        setActiveTab('inventory');
    };

    const rejectLabel = async (id) => {
        try {
            await api.delete(`/api/admin/label/${id}`, getConfig());
            fetchAdminData(token);
        } catch { alert('Action failed'); }
    };

    const handleReportAction = async (id, status) => {
        if (cooldown) return;
        setCooldown(true);
        try {
            await api.put(`/api/admin/report/${id}`, { status }, getConfig());
            fetchAdminData(token);
        } catch { alert("Action failed"); }
        setTimeout(() => setCooldown(false), 1200);
    };

    const publishAlert = async (e) => {
        e.preventDefault();
        if (cooldown) return;
        setCooldown(true);
        try {
            await api.post(`/api/admin/alert`, { ...newAlert, expiryHours: Number(newAlert.expiryHours) }, getConfig());
            alert("🚨 Alert Published!");
            setNewAlert({ title: '', message: '', level: 'info', expiryHours: 24, isNational: true, city: '' });
            fetchAdminData(token);
        } catch { alert("Failed to publish alert"); }
        setTimeout(() => setCooldown(false), 2000);
    };

    const deleteAlert = async (id) => {
        if(!confirm("Delete this alert?")) return;
        if (cooldown) return;
        setCooldown(true);
        try {
            await api.delete(`/api/admin/alert/${id}`, getConfig());
            fetchAdminData(token);
        } catch { alert("Failed delete"); }
        setTimeout(() => setCooldown(false), 1000);
    };

    const publishCard = async (e) => {
        e.preventDefault();
        if (cooldown) return;
        setCooldown(true);
        try {
            await api.post(`/api/content/card`, card, getConfig());
            alert("🧠 Education Card Live!");
            setCard({ title: '', poisonName: '', damage: '', tip: '', type: 'did_you_know', language: 'en' });
        } catch { alert("Failed to publish card"); }
        setTimeout(() => setCooldown(false), 1500);
    };

    if (loading) return (
        <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center text-white space-y-4">
            <ShieldAlert size={48} className="text-red-500 animate-pulse" />
            <p className="text-xs font-mono tracking-widest text-red-500 uppercase">Verifying Secured Connection...</p>
        </div>
    );

    if (!token) return (
        <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
            <form onSubmit={handleLogin} className="w-full max-w-sm bg-[#121212] border border-white/10 rounded-2xl p-6 space-y-4">
                <h1 className="text-xl font-black text-white">Admin login</h1>
                <label className="block text-sm text-gray-400">
                    Password
                    <input type="password" autoComplete="current-password" required autoFocus
                        value={password} onChange={e => setPassword(e.target.value)}
                        className="mt-2 w-full bg-black border border-white/10 p-3.5 rounded-xl text-white outline-none focus:border-[#1DBF73]" />
                </label>
                {loginError && <p role="alert" className="text-sm text-red-400">{loginError}</p>}
                <button type="submit" className="w-full bg-[#1DBF73] text-black font-bold py-3.5 rounded-xl">Log in</button>
                <button type="button" onClick={() => navigate('/')} className="w-full text-sm text-gray-400">Back to app</button>
            </form>
        </div>
    );

    return (
        // 🌑 PREMIUM DARK BACKGROUND
        <div className="min-h-screen bg-[#0A0A0A] text-white pb-20 font-sans selection:bg-red-500/30">
            
            {/* 🟢 HEADER */}
            <div className="bg-[#121212]/80 backdrop-blur-xl p-4 shadow-2xl flex flex-col md:flex-row items-center justify-between border-b border-white/5 sticky top-0 z-50 gap-4">
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <button onClick={() => navigate('/')} className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/5">
                        <ArrowLeft size={20} className="text-white" />
                    </button>
                    <h1 className="text-xl font-black flex items-center gap-2 text-white tracking-tight">
                        <span className="bg-red-500/20 p-1.5 rounded-lg border border-red-500/20"><ShieldAlert className="text-red-500" size={20} /></span>
                        ADMIN <span className="text-red-500">PANEL</span>
                    </h1>
                </div>
                
                {/* 🔹 TABS */}
                <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-hide">
                    {[
                        { id: 'inventory', icon: Package, label: 'Inventory', color: 'bg-[#1DBF73]' },
                        { id: 'reports', icon: Bell, label: 'Reports', color: 'bg-blue-600' },
                        { id: 'alerts', icon: AlertTriangle, label: 'Alerts', color: 'bg-red-600' },
                        { id: 'education', icon: Lightbulb, label: 'Education', color: 'bg-purple-600' },
                        { id: 'system', icon: Server, label: 'System', color: 'bg-orange-600' },
                    ].map(tab => (
                        <button 
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)} 
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all duration-300 border border-transparent ${
                                activeTab === tab.id 
                                ? `${tab.color} text-black shadow-[0_0_15px_rgba(255,255,255,0.2)] scale-105` 
                                : 'bg-white/5 text-gray-400 hover:bg-white/10 border-white/5'
                            }`}
                        >
                            <tab.icon size={14} /> {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-6 max-w-6xl mx-auto space-y-8">
                
                {/* 📊 STATS OVERVIEW */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-[#121212] p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                        <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-1">Products</p>
                        <p className="text-3xl font-black text-white">{stats?.totalProducts || 0}</p>
                    </div>
                    <div className="bg-[#121212] p-5 rounded-2xl border border-red-500/20 bg-red-500/5">
                        <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest mb-1">High sugar, fat or salt</p>
                        <p className="text-3xl font-black text-red-500">{stats?.highProducts || 0}</p>
                    </div>
                    <div className="bg-[#121212] p-5 rounded-2xl border border-blue-500/20 bg-blue-500/5">
                        <p className="text-blue-400 text-[10px] font-bold uppercase tracking-widest mb-1">Active Alerts</p>
                        <p className="text-3xl font-black text-blue-500">{stats?.activeAlerts || 0}</p>
                    </div>
                    <div className="bg-[#121212] p-5 rounded-2xl border border-green-500/20 bg-green-500/5 flex flex-col justify-center">
                        <p className="text-[#1DBF73] text-[10px] font-bold uppercase tracking-widest mb-1">System Status</p>
                        <p className="text-lg font-bold text-[#1DBF73] flex items-center gap-2">
                            <Activity size={18} className="animate-pulse"/> ONLINE
                        </p>
                    </div>
                </div>

                {/* --- 📦 TAB: INVENTORY --- */}
                {activeTab === 'inventory' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
                        {/* ADD FORM */}
                        <div className="lg:col-span-1 bg-[#121212] p-6 rounded-[2rem] border border-white/10 h-fit shadow-2xl">
                            <div className="flex items-center gap-3 mb-6 text-[#1DBF73]">
                                <div className="p-2 bg-[#1DBF73]/10 rounded-lg">
                                    <Package size={24} />
                                </div>
                                <h2 className="text-xl font-bold text-white">Add Product</h2>
                            </div>
                            <form onSubmit={handleAddProduct} className="space-y-4">
                                <div>
                                    <label className="text-[10px] text-gray-500 font-bold uppercase ml-1 mb-1 block">Barcode</label>
                                    <input required value={newProduct.barcode} onChange={e=>setNewProduct({...newProduct, barcode: e.target.value})} className="w-full bg-black p-3.5 rounded-xl border border-white/10 focus:border-[#1DBF73] text-white outline-none transition-colors" placeholder="e.g. 890123..." />
                                </div>
                                <div>
                                    <label className="text-[10px] text-gray-500 font-bold uppercase ml-1 mb-1 block">Name</label>
                                    <input required value={newProduct.name} onChange={e=>setNewProduct({...newProduct, name: e.target.value})} className="w-full bg-black p-3.5 rounded-xl border border-white/10 focus:border-[#1DBF73] text-white outline-none transition-colors" placeholder="e.g. Coca Cola" />
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    {Object.entries(NUTRITION_FIELDS).map(([key, label]) => (
                                        <label key={key} className="text-xs text-gray-300">{label}
                                            <input type="number" min="0" max="100" step="any" value={newProduct.nutrition[key]} onChange={e => setNewProduct({ ...newProduct, nutrition: { ...newProduct.nutrition, [key]: e.target.value } })} className="mt-1 w-full bg-black p-3 rounded-xl border border-white/10 text-white" />
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-400">Per 100 g or 100 ml. Leave empty if the pack does not say.</p>
                                <label className="flex items-center gap-2 text-sm text-gray-300">
                                    <input type="checkbox" checked={newProduct.isDrink} onChange={e => setNewProduct({ ...newProduct, isDrink: e.target.checked })} /> This is a drink
                                </label>
                                <div>
                                    <label className="text-[10px] text-gray-500 font-bold uppercase ml-1 mb-1 block">Ingredients</label>
                                    <textarea value={newProduct.ingredients} onChange={e=>setNewProduct({...newProduct, ingredients: e.target.value})} className="w-full bg-black p-3.5 rounded-xl border border-white/10 focus:border-[#1DBF73] text-white outline-none h-24 resize-none" placeholder="Sugar, Water..." />
                                </div>
                                <button type="submit" disabled={cooldown} className="w-full bg-[#1DBF73] text-black font-bold py-4 rounded-xl hover:bg-[#15a362] transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
                                    <Plus size={20} /> {cooldown ? 'Adding...' : 'ADD TO DATABASE'}
                                </button>
                            </form>
                        </div>
                        {/* INSTRUCTIONS */}
                        <div className="lg:col-span-2 bg-[#121212]/50 p-10 rounded-[2rem] border border-white/5 border-dashed flex flex-col items-center justify-center text-center">
                            <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mb-6">
                                <Database size={40} className="text-gray-500" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-2">Live Database Manager</h3>
                            <p className="text-gray-500 max-w-md">
                                Add products here to instantly populate the global HealthyBite database. Changes reflect in real-time for all users.
                            </p>
                        </div>
                    </div>
                )}

                {/* --- 🔔 TAB: REPORTS --- */}
                {activeTab === 'reports' && (
                    <div className="space-y-4 animate-fade-in max-w-4xl mx-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-white">Pending User Reports</h2>
                            <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full text-gray-400">{reports.length + labels.length} Pending</span>
                        </div>
                        
                        {ai && <p className="text-sm text-gray-300">Photo reading: {ai.available ? 'on' : 'off'}. This month ${ai.usd.toFixed(2)} of ${ai.limitUsd.toFixed(2)}, {ai.reads} reads.</p>}
                        {labels.map(label => (
                            <div key={label._id} className="bg-white/5 rounded-2xl p-4 border border-white/10">
                                <p className="font-bold text-white">New product: {label.name}</p>
                                <p className="text-xs text-gray-400">{label.barcode}</p>
                                <p className="text-sm text-gray-300 my-2 break-words">{label.ingredientsText}</p>
                                <div className="flex gap-3">
                                    <button onClick={() => openLabel(label)} className="flex-1 bg-green-500/20 text-green-400 border border-green-500/30 py-2 rounded-xl font-bold text-sm">Check and add</button>
                                    <button onClick={() => rejectLabel(label._id)} className="flex-1 bg-red-500/20 text-red-400 border border-red-500/30 py-2 rounded-xl font-bold text-sm">Reject</button>
                                </div>
                            </div>
                        ))}
                        {reports.length === 0 && (
                            <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl">
                                <p className="text-gray-500">No pending reports. Great job! 🎉</p>
                            </div>
                        )}

                        {reports.map((report) => (
                            <div key={report._id} className="bg-[#121212] p-5 rounded-2xl border border-white/5 shadow-lg flex flex-col md:flex-row gap-6">
                                <div className="flex-1">
                                    <div className="flex items-start justify-between mb-2">
                                        <div>
                                            <h3 className="font-bold text-white text-lg">{report.productName || "Unknown Product"}</h3>
                                            <p className="text-xs text-blue-400 font-mono mt-1">{report.barcode}</p>
                                        </div>
                                        <span className="text-[10px] font-bold bg-yellow-500/10 text-yellow-400 px-2 py-1 rounded uppercase border border-yellow-500/20">{report.issueType}</span>
                                    </div>
                                    <div className="bg-black/40 p-3 rounded-xl border border-white/5 text-gray-400 text-sm mt-2 italic">
                                        "{report.description}"
                                    </div>
                                </div>
                                <div className="flex md:flex-col gap-3 justify-center min-w-[120px]">
                                    <button onClick={() => handleReportAction(report._id, 'Resolved')} disabled={cooldown} className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/30 py-2 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"><CheckCircle size={16} /> Approve</button>
                                    <button onClick={() => handleReportAction(report._id, 'Rejected')} disabled={cooldown} className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 py-2 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"><XCircle size={16} /> Reject</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* --- 🚨 TAB: ALERTS --- */}
                {activeTab === 'alerts' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in">
                        <div className="bg-[#121212] p-6 rounded-[2rem] border border-red-500/20 shadow-2xl">
                            <h2 className="text-lg font-bold text-red-400 mb-6 flex items-center gap-2">
                                <Bell size={20} /> Publish National Alert
                            </h2>
                            <form onSubmit={publishAlert} className="space-y-4">
                                <input type="text" placeholder="Alert Title" required
                                    value={newAlert.title} onChange={e=>setNewAlert({...newAlert, title: e.target.value})}
                                    className="w-full bg-black border border-white/10 p-3.5 rounded-xl text-white focus:border-red-500 outline-none transition-colors"
                                />
                                <textarea placeholder="Message..." required
                                    value={newAlert.message} onChange={e=>setNewAlert({...newAlert, message: e.target.value})}
                                    className="w-full bg-black border border-white/10 p-3.5 rounded-xl text-white focus:border-red-500 outline-none h-28 resize-none transition-colors"
                                />
                                <div className="flex gap-4">
                                    <select value={newAlert.level} onChange={e=>setNewAlert({...newAlert, level: e.target.value})} className="bg-black border border-white/10 p-3.5 rounded-xl text-white flex-1 focus:border-red-500 outline-none">
                                        <option value="info">Info</option>
                                        <option value="warning">Warning</option>
                                        <option value="emergency">Emergency</option>
                                    </select>
                                    <select value={newAlert.expiryHours} onChange={e=>setNewAlert({...newAlert, expiryHours: e.target.value})} className="bg-black border border-white/10 p-3.5 rounded-xl text-white flex-1 focus:border-red-500 outline-none">
                                        <option value="6">6 Hrs</option>
                                        <option value="24">24 Hrs</option>
                                        <option value="48">48 Hrs</option>
                                    </select>
                                </div>
                                <button type="submit" disabled={cooldown} className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 py-4 rounded-xl font-bold text-white shadow-lg shadow-red-900/40 transition-all active:scale-95">
                                    {cooldown ? 'Publishing...' : 'PUBLISH ALERT'}
                                </button>
                            </form>
                        </div>
                        
                        <div className="space-y-4">
                             <h2 className="text-lg font-bold text-gray-300 px-2">Active History</h2>
                             {alerts.length === 0 && <p className="text-gray-500 italic px-2">No active alerts.</p>}
                             {alerts.map((alert) => (
                                <div key={alert._id} className="bg-[#121212] p-4 rounded-xl border border-white/5 flex justify-between items-center group hover:border-white/10">
                                    <div>
                                        <h3 className="font-bold text-white text-sm">{alert.title} <span className="text-xs ml-2 px-2 py-0.5 rounded bg-white/5 text-gray-400 uppercase">{alert.level}</span></h3>
                                        <p className="text-[10px] text-gray-500 mt-1">Expires: {new Date(alert.expiresAt).toLocaleDateString()}</p>
                                    </div>
                                    <button onClick={() => deleteAlert(alert._id)} disabled={cooldown} className="bg-white/5 p-2 rounded-lg hover:bg-red-500 hover:text-white text-gray-500 transition-all">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* --- 💡 TAB: EDUCATION --- */}
                {activeTab === 'education' && (
                    <div className="max-w-2xl mx-auto animate-fade-in">
                        <div className="bg-[#121212] p-8 rounded-[2rem] border border-purple-500/20 shadow-2xl">
                            <h2 className="text-lg font-bold text-purple-400 mb-6 flex items-center gap-2">
                                <Lightbulb size={24} /> Create Daily Health Card
                            </h2>
                            <form onSubmit={publishCard} className="space-y-5">
                                <input type="text" placeholder="Title (e.g. The Sugar Trap)" required 
                                    value={card.title} onChange={e=>setCard({...card, title: e.target.value})} 
                                    className="w-full bg-black border border-white/10 p-4 rounded-2xl text-white focus:border-purple-500 outline-none transition-colors" 
                                />
                                <div className="flex gap-4">
                                    <input type="text" placeholder="Topic (e.g. Palm oil)" required 
                                        value={card.poisonName} onChange={e=>setCard({...card, poisonName: e.target.value})} 
                                        className="flex-1 bg-black border border-white/10 p-4 rounded-2xl text-white focus:border-purple-500 outline-none transition-colors" 
                                    />
                                    <select value={card.type} onChange={e=>setCard({...card, type: e.target.value})} className="bg-black border border-white/10 p-4 rounded-2xl text-white focus:border-purple-500 outline-none">
                                        <option value="did_you_know">Did You Know</option>
                                        <option value="alert">Alert</option>
                                        <option value="myth_buster">Myth Buster</option>
                                    </select>
                                    <select value={card.language} onChange={e=>setCard({...card, language: e.target.value})} className="bg-black border border-white/10 p-4 rounded-2xl text-white focus:border-purple-500 outline-none">
                                        <option value="en">English</option>
                                        <option value="hi">Hindi</option>
                                    </select>
                                </div>
                                <input type="text" placeholder="Short fact (with a source you trust)" required 
                                    value={card.damage} onChange={e=>setCard({...card, damage: e.target.value})} 
                                    className="w-full bg-black border border-white/10 p-4 rounded-2xl text-white focus:border-purple-500 outline-none transition-colors" 
                                />
                                <textarea placeholder="Tip" required 
                                    value={card.tip} onChange={e=>setCard({...card, tip: e.target.value})} 
                                    className="w-full bg-black border border-white/10 p-4 rounded-2xl text-white h-28 focus:border-purple-500 outline-none resize-none transition-colors" 
                                />
                                <button type="submit" disabled={cooldown} className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 py-4 rounded-2xl font-bold text-white shadow-lg shadow-purple-900/40 transition-all active:scale-95">
                                    {cooldown ? 'Processing...' : 'PUBLISH CARD'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* --- 🔌 TAB: SYSTEM (BACKUP) --- */}
                {activeTab === 'system' && (
                    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
                        <div className="bg-[#121212] p-8 rounded-[2rem] border border-orange-500/20 text-center shadow-2xl">
                            <h2 className="text-2xl font-black text-white mb-2">Disaster Recovery</h2>
                            <p className="text-gray-500 mb-8">Create a full snapshot of the HealthyBite Database.</p>
                            
                            <button onClick={handleBackup} disabled={cooldown} className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-5 px-10 rounded-full shadow-[0_0_30px_rgba(234,88,12,0.4)] transition-all active:scale-95 flex items-center gap-3 mx-auto disabled:opacity-50 border border-orange-400/20">
                                <Database size={24} /> {cooldown ? 'Backing up...' : 'BACKUP DATABASE NOW'}
                            </button>
                        </div>

                        <div>
                            <h3 className="text-lg font-bold text-gray-300 mb-4 px-2">Backup History</h3>
                            <div className="space-y-2">
                                {backups.length === 0 && <p className="text-gray-500 italic px-2">No backups found.</p>}
                                {backups.map((file, idx) => (
                                    <div key={idx} className="bg-[#121212] p-4 rounded-xl border border-white/5 flex justify-between items-center group hover:border-white/10 transition-colors">
                                        <span className="font-mono text-xs md:text-sm text-gray-400">{file}</span>
                                        <span className="text-[10px] text-[#1DBF73] font-bold bg-[#1DBF73]/10 border border-[#1DBF73]/20 px-2 py-1 rounded">SECURE JSON</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default AdminPanel;