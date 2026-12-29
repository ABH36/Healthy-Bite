import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Bell, BookOpen, Download, House, Info, Lightbulb, Scale, ScanLine, Users, WifiOff, X } from 'lucide-react';
import api from '../utils/api';
import { lang, t } from '../utils/lang';
import { getVerdict } from '../utils/verdict';
import { describeExpiry } from '../utils/expiry';
import { refreshNotifications } from '../utils/notifications';
import ProductImage from '../components/ProductImage';
import TopBar from '../components/TopBar';

const readJson = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

const greeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return t('Good morning', 'शुभ प्रभात');
    if (hour >= 12 && hour < 17) return t('Good afternoon', 'नमस्ते');
    return t('Good evening', 'शुभ संध्या');
};

const ALERTS = {
    emergency: { icon: AlertTriangle, style: 'bg-red-950 border-red-500/60 text-red-100' },
    warning: { icon: Bell, style: 'bg-yellow-950 border-yellow-500/60 text-yellow-100' },
    info: { icon: Info, style: 'bg-blue-950 border-blue-500/60 text-blue-100' }
};

const CARD = 'w-full bg-card border border-white/10 rounded-2xl p-4 text-left';

const Home = () => {
    const navigate = useNavigate();
    const [me, setMe] = useState(null);
    const [stock, setStock] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [card, setCard] = useState(null);
    const [history, setHistory] = useState(() => readJson('safebite_history') || []);
    const [compareItem, setCompareItem] = useState(() => readJson('safebite_compare_item'));
    const [offline, setOffline] = useState(!navigator.onLine);
    const [installPrompt, setInstallPrompt] = useState(null);

    useEffect(() => {
        const load = (url, use) => api.get(url).then(({ data }) => use(data.data)).catch(() => { /* each part can be missing */ });
        load('/api/user/me', setMe);
        load('/api/stock', setStock);
        load('/api/alerts', setAlerts);
        load(`/api/content/daily-card?lang=${lang}`, setCard);
        refreshNotifications();
    }, []);

    useEffect(() => {
        const update = () => setOffline(!navigator.onLine);
        const keepPrompt = (e) => { e.preventDefault(); setInstallPrompt(e); };
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        window.addEventListener('beforeinstallprompt', keepPrompt);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
            window.removeEventListener('beforeinstallprompt', keepPrompt);
        };
    }, []);

    // The family may have changed since the scan, so the answer is asked again
    const openHistory = async (item) => {
        try {
            const { data } = await api.get(`/api/products/barcode/${item.barcode}`, { timeout: 10000 });
            navigate('/result', { state: { product: data.data, alternatives: data.alternatives, barcode: item.barcode } });
        } catch {
            navigate('/result', { state: { product: item.fullData, barcode: item.barcode, saved: true } });
        }
    };

    const clearHistory = () => {
        if (!confirm(t('Clear your recent scans?', 'पिछले स्कैन मिटाएं?'))) return;
        localStorage.removeItem('safebite_history');
        setHistory([]);
    };

    const named = me && me.name !== 'User';
    const people = me ? [named ? me.name : t('You', 'आप'), ...me.family.map(p => p.name)] : [];
    const isSetUp = me && (me.family.length > 0 || me.me.allergens.length > 0 || me.me.watch.length > 0 || me.me.dietType !== 'No Preference');
    const soon = stock.filter(item => describeExpiry(item.expiresOn).soon);

    return (
        <div className="p-4 pt-20 pb-10 max-w-md mx-auto space-y-4">
            <TopBar />

            {offline && <p role="status" className="flex items-center gap-2 text-sm text-yellow-200 bg-yellow-950 border border-yellow-500/40 rounded-2xl p-3"><WifiOff size={18} />{t('You are offline', 'इंटरनेट नहीं है')}</p>}

            {alerts.map(alert => {
                const { icon: Icon, style } = ALERTS[alert.level] || ALERTS.info;
                return (
                    <div key={alert._id} role="alert" className={`flex gap-3 p-4 rounded-2xl border ${style}`}>
                        <Icon size={20} className="shrink-0 mt-0.5" />
                        <div><p className="font-bold text-sm">{alert.title}</p><p className="text-sm">{alert.message}</p></div>
                    </div>
                );
            })}

            <h1 className="text-2xl font-black text-white">{greeting()}{named && `, ${me.name}`}</h1>

            <button onClick={() => navigate('/scan')} className="w-full bg-brand text-black rounded-3xl p-6 flex items-center gap-4 text-left active:scale-[0.98] transition-transform">
                <ScanLine size={44} strokeWidth={2.5} className="shrink-0" />
                <span className="flex-1">
                    <span className="block text-xl font-black">{t('Scan a pack', 'पैकेट स्कैन करें')}</span>
                    <span className="block text-sm font-medium">{t('See if it is OK for your family', 'देखें, परिवार के लिए ठीक है या नहीं')}</span>
                </span>
                <ArrowRight size={22} />
            </button>

            {compareItem && (
                <div className={`${CARD} flex items-center gap-3`}>
                    <Scale size={20} className="text-indigo-300 shrink-0" />
                    <p className="flex-1 min-w-0 text-sm text-white">{t('Scan another pack to compare with', 'तुलना के लिए दूसरा पैकेट स्कैन करें:')} <b>{compareItem.name}</b></p>
                    <button onClick={() => { localStorage.removeItem('safebite_compare_item'); setCompareItem(null); }} aria-label={t('Stop comparing', 'तुलना बंद करें')} className="p-2 text-gray-300"><X size={18} /></button>
                </div>
            )}

            {me && (
                <button onClick={() => navigate('/profile')} className={`${CARD} flex items-center gap-3`}>
                    <Users size={22} className="text-brand shrink-0" />
                    <span className="flex-1 min-w-0">
                        <span className="block text-base font-bold text-white">{isSetUp ? t('Checking for', 'इनके लिए जांच') : t('Add allergies and family', 'एलर्जी और परिवार जोड़ें')}</span>
                        <span className="block text-sm text-gray-300 truncate">{isSetUp ? people.join(', ') : t('Then every scan is checked for each of you', 'फिर हर स्कैन सबके लिए जांचा जाएगा')}</span>
                    </span>
                    <ArrowRight size={18} className="text-gray-400" />
                </button>
            )}

            <button onClick={() => navigate('/stock')} className={`${CARD} flex items-center gap-3 ${soon.length > 0 ? 'border-yellow-500/50' : ''}`}>
                <House size={22} className={`shrink-0 ${soon.length > 0 ? 'text-yellow-400' : 'text-brand'}`} />
                <span className="flex-1 min-w-0">
                    <span className="block text-base font-bold text-white">{soon.length > 0 ? t('Use these first', 'पहले ये इस्तेमाल करें') : t('At home', 'घर में')}</span>
                    {soon.length > 0
                        ? soon.slice(0, 3).map(item => <span key={item.id} className="block text-sm text-gray-200 truncate">{item.name} · <span className={describeExpiry(item.expiresOn).style}>{describeExpiry(item.expiresOn).text}</span></span>)
                        : <span className="block text-sm text-gray-300">{stock.length > 0 ? t(`${stock.length} things, nothing expires soon`, `${stock.length} चीज़ें, अभी कुछ खराब नहीं हो रहा`) : t('Keep a list and never waste food', 'सूची बनाएं और खाना बर्बाद होने से बचाएं')}</span>}
                </span>
                <ArrowRight size={18} className="text-gray-400" />
            </button>

            {history.length > 0 && (
                <section>
                    <div className="flex justify-between items-center mb-2">
                        <h2 className="text-base font-bold text-white">{t('Recent scans', 'पिछले स्कैन')}</h2>
                        <button onClick={clearHistory} className="text-sm text-gray-400 p-2">{t('Clear', 'मिटाएं')}</button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                        {history.map(item => {
                            const verdict = getVerdict(item.status);
                            return (
                                <button key={item.barcode} onClick={() => openHistory(item)} className="shrink-0 w-24 text-left">
                                    <ProductImage product={item} className={`w-24 h-24 rounded-2xl object-cover border-2 ${verdict.panel}`} />
                                    <span className="block text-sm text-white truncate mt-1">{item.name}</span>
                                    <span className={`block text-xs font-bold ${verdict.text}`}>{verdict[lang]}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}

            <button onClick={() => navigate('/library')} className={`${CARD} flex items-center gap-3`}>
                <BookOpen size={22} className="text-brand shrink-0" />
                <span className="flex-1 text-base font-bold text-white">{t('Ingredient guide', 'सामग्री गाइड')}</span>
                <ArrowRight size={18} className="text-gray-400" />
            </button>

            {installPrompt && (
                <button onClick={async () => { installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }} className={`${CARD} flex items-center gap-3`}>
                    <Download size={22} className="text-brand shrink-0" />
                    <span className="flex-1 text-base font-bold text-white">{t('Put HealthyBite on your home screen', 'HealthyBite को होम स्क्रीन पर रखें')}</span>
                </button>
            )}

            {card && (
                <section className={CARD}>
                    <p className="flex items-center gap-2 text-sm font-bold text-brand"><Lightbulb size={18} />{t('Did you know?', 'क्या आप जानते हैं?')}</p>
                    <h2 className="text-base font-bold text-white mt-2">{card.title}</h2>
                    <p className="text-sm text-gray-300 mt-1">{card.tip}</p>
                </section>
            )}

            <footer className="flex justify-center gap-1 text-sm text-gray-400">
                <button onClick={() => navigate('/about')} className="p-3">{t('How we check', 'हम कैसे जांचते हैं')}</button>
                <button onClick={() => navigate('/privacy-policy')} className="p-3">{t('Privacy', 'प्राइवेसी')}</button>
                <button onClick={() => navigate('/terms')} className="p-3">{t('Terms', 'शर्तें')}</button>
            </footer>
        </div>
    );
};

export default Home;
