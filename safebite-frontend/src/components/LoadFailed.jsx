import React from 'react';
import { t } from '../utils/lang';

const LoadFailed = ({ onRetry }) => (
    <div role="alert" className="text-sm text-gray-200 space-y-3">
        <p>{t('Could not load. Check your internet.', 'लोड नहीं हुआ। इंटरनेट देखें।')}</p>
        <button onClick={onRetry} className="px-4 py-3 rounded-xl bg-white/10 font-bold">{t('Try again', 'फिर कोशिश करें')}</button>
    </div>
);

export default LoadFailed;
