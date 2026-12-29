import React, { useEffect, useLayoutEffect, useRef, useState, Suspense, lazy } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import Home from './pages/Home';
import BottomNav from './components/BottomNav';
import SplashScreen from './components/SplashScreen';
import ErrorBoundary from './components/ErrorBoundary';
import { listenForMessages } from './utils/firebase';
import { t } from './utils/lang';
import { notificationsOn } from './utils/notifications';

const Scanner = lazy(() => import('./pages/Scanner'));
const Result = lazy(() => import('./pages/Result'));
const LabelPage = lazy(() => import('./pages/LabelPage'));
const Stock = lazy(() => import('./pages/Stock'));
const Family = lazy(() => import('./pages/Family'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Compare = lazy(() => import('./pages/Compare'));
const IngredientGuide = lazy(() => import('./pages/IngredientGuide'));
const About = lazy(() => import('./pages/About'));
const Legal = lazy(() => import('./pages/Legal'));
const AdminPanel = lazy(() => import('./admin/AdminPanel'));

const SPLASH = 'hb_splash_shown';

function App() {
    const location = useLocation();
    const isScanPage = location.pathname === '/scan';
    const [splash, setSplash] = useState(() => location.pathname === '/' && !sessionStorage.getItem(SPLASH));
    const [message, setMessage] = useState(null);

    useEffect(() => {
        const timer = setTimeout(() => { setSplash(false); sessionStorage.setItem(SPLASH, 'true'); }, 700);
        return () => clearTimeout(timer);
    }, []);

    // A notification that arrives while the app is open
    useEffect(() => (notificationsOn() ? listenForMessages(({ notification }) => setMessage(notification)) : undefined), []);

    // Every page starts at the top, not where the last one was scrolled to
    const scroller = useRef(null);
    useLayoutEffect(() => { scroller.current.scrollTop = 0; }, [location.key]);

    return (
        <div className="fixed inset-0 bg-page overflow-hidden flex flex-col">
            {splash && <SplashScreen />}
            {message && (
                <div role="alert" className="fixed top-3 left-3 right-3 z-[90] max-w-md mx-auto flex gap-3 bg-[#1b1b1b] border border-white/20 rounded-2xl p-4 shadow-2xl">
                    <div className="flex-1"><p className="font-bold text-white text-sm">{message.title}</p><p className="text-sm text-gray-200">{message.body}</p></div>
                    <button onClick={() => setMessage(null)} aria-label={t('Close', 'बंद करें')} className="p-1 text-gray-300"><X size={18} /></button>
                </div>
            )}
            <div ref={scroller} className={`flex-1 w-full overflow-y-auto overflow-x-hidden ${isScanPage ? '' : 'pb-24'}`}>
                <ErrorBoundary key={location.pathname}>
                    <Suspense fallback={<p className="text-sm text-gray-300 text-center pt-40">{t('Loading...', 'लोड हो रहा है...')}</p>}>
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/scan" element={<Scanner />} />
                            <Route path="/result" element={<Result />} />
                            <Route path="/label" element={<LabelPage />} />
                            <Route path="/stock" element={<Stock />} />
                            <Route path="/profile" element={<Family />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/compare" element={<Compare />} />
                            <Route path="/library" element={<IngredientGuide />} />
                            <Route path="/about" element={<About />} />
                            <Route path="/privacy-policy" element={<Legal page="privacy" />} />
                            <Route path="/terms" element={<Legal page="terms" />} />
                            <Route path="/admin" element={<AdminPanel />} />
                            <Route path="*" element={<Home />} />
                        </Routes>
                    </Suspense>
                </ErrorBoundary>
            </div>
            {!isScanPage && <BottomNav />}
        </div>
    );
}

export default App;
