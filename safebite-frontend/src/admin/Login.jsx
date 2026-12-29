import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { getDeviceId } from '../utils/device';
import { BOX, FIELD, Field, Submit } from './ui';

const Login = ({ notice, onLogin }) => {
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [error, setError] = useState(notice);
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            onLogin((await api.post('/api/admin/login', { password, deviceId: getDeviceId() })).data.token);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not reach the server.');
            setBusy(false);
        }
    };

    return (
        <div className="min-h-full flex items-center justify-center p-6 pt-24">
            <form onSubmit={submit} className={`${BOX} w-full max-w-sm space-y-4`}>
                <h1 className="text-xl font-black text-white">Admin login</h1>
                <Field label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className={FIELD} /></Field>
                {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                <Submit busy={busy}>Log in</Submit>
                <button type="button" onClick={() => navigate('/')} className="w-full text-sm text-gray-300">Back to the app</button>
            </form>
        </div>
    );
};

export default Login;
