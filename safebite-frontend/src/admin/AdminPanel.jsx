import React, { useCallback, useEffect, useState } from 'react';
import api from '../utils/api';
import LoadFailed from '../components/LoadFailed';
import PageHeader from '../components/PageHeader';
import Alerts from './Alerts';
import Cards from './Cards';
import Login from './Login';
import ProductForm from './ProductForm';
import Reports from './Reports';
import { BOX } from './ui';

const SESSION = 'sb_admin_jwt'; // only in this browser tab
const TABS = { products: 'Products', reports: 'Reports', alerts: 'Alerts', cards: 'Cards' };
const EMPTY_PRODUCT = { barcode: '', name: '', brand: '', ingredients: '', isDrink: false, nutrition: { sugars: '', saturates: '', salt: '' } };

const AdminPanel = () => {
    const [token, setToken] = useState(() => sessionStorage.getItem(SESSION));
    const [notice, setNotice] = useState('');
    const [tab, setTab] = useState('products');
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [product, setProduct] = useState(EMPTY_PRODUCT);

    const login = (value) => { sessionStorage.setItem(SESSION, value); setNotice(''); setToken(value); };
    const logout = useCallback((message = '') => {
        sessionStorage.removeItem(SESSION);
        setNotice(message);
        setToken(null);
        setData(null);
    }, []);

    const request = useCallback(async (method, url, body) => {
        try { return (await api({ method, url, data: body, headers: { Authorization: `Bearer ${token}` } })).data; }
        catch (err) {
            if (err.response?.status === 401) logout('Please log in again.');
            throw err;
        }
    }, [token, logout]);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const [{ stats }, reports, labels, alerts] = await Promise.all(['stats', 'reports', 'labels', 'alerts-history'].map(name => request('get', `/api/admin/${name}`)));
            setData({ stats, reports: reports.data, labels: labels.data, ai: labels.ai, alerts: alerts.data });
        } catch { setFailed(true); }
    }, [request]);
    useEffect(() => { if (token) load(); }, [token, load]);

    // Returns true when it worked
    const run = async (method, url, body, done) => {
        setBusy(true);
        try {
            await request(method, url, body);
            if (done) alert(done);
            await load();
            return true;
        } catch (err) {
            alert(err.response?.data?.message || 'That did not work.');
            return false;
        } finally { setBusy(false); }
    };

    const addProduct = async (e) => {
        e.preventDefault();
        if (await run('post', '/api/products', product, `Added: ${product.name}`)) setProduct(EMPTY_PRODUCT);
    };

    // Opens a label in the product form. It is only added after the admin has checked it.
    const openLabel = ({ barcode, name, brand, ingredientsText, nutrition, isDrink }) => {
        const shown = Object.fromEntries(Object.keys(EMPTY_PRODUCT.nutrition).map(key => [key, nutrition?.[key] ?? '']));
        setProduct({ barcode, name, brand, ingredients: ingredientsText, nutrition: shown, isDrink });
        setTab('products');
    };

    if (!token) return <Login notice={notice} onLogin={login} />;
    const waiting = data ? data.reports.length + data.labels.length : 0;

    return (
        <div className="p-4 pb-10 max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <PageHeader title="Admin" />
                <button onClick={() => logout()} className="p-3 text-sm text-gray-300">Log out</button>
            </div>
            {failed && <LoadFailed onRetry={load} />}
            {!data && !failed && <p className="text-gray-300">Loading...</p>}

            {data && (
                <>
                    <dl className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[['Products', data.stats.totalProducts], ['High sugar, fat or salt', data.stats.highProducts], ['Not enough data', data.stats.unknownProducts], ['Active alerts', data.stats.activeAlerts]].map(([label, value]) => (
                            <div key={label} className={BOX}><dt className="text-sm text-gray-300">{label}</dt><dd className="text-2xl font-black text-white">{value}</dd></div>
                        ))}
                    </dl>
                    <nav className="flex gap-2 overflow-x-auto scrollbar-hide">
                        {Object.entries(TABS).map(([id, label]) => (
                            <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap ${tab === id ? 'bg-brand text-black' : 'bg-white/10 text-white'}`}>
                                {label}{id === 'reports' && waiting > 0 && ` (${waiting})`}
                            </button>
                        ))}
                    </nav>
                    {tab === 'products' && <ProductForm product={product} onChange={setProduct} onSubmit={addProduct} busy={busy} />}
                    {tab === 'reports' && (
                        <Reports labels={data.labels} reports={data.reports} ai={data.ai} busy={busy} onOpenLabel={openLabel}
                            onRejectLabel={id => run('delete', `/api/admin/label/${id}`)} onCloseReport={(id, status) => run('put', `/api/admin/report/${id}`, { status })} />
                    )}
                    {tab === 'alerts' && (
                        <Alerts alerts={data.alerts} busy={busy} onPublish={alertBody => run('post', '/api/admin/alert', alertBody, 'Published.')}
                            onDelete={id => confirm('Delete this alert?') && run('delete', `/api/admin/alert/${id}`)} />
                    )}
                    {tab === 'cards' && <Cards busy={busy} onPublish={card => run('post', '/api/content/card', card, 'Published.')} />}
                </>
            )}
        </div>
    );
};

export default AdminPanel;
