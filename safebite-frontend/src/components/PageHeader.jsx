import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { t } from '../utils/lang';

// Back button and title. Without `onBack` it returns to the start page.
const PageHeader = ({ title, onBack, onTitleClick }) => {
    const navigate = useNavigate();
    return (
        <header className="flex items-center gap-2 mb-2">
            <button onClick={onBack || (() => navigate('/'))} aria-label={t('Back', 'वापस')} className="p-3 -ml-3 text-white"><ArrowLeft size={22} /></button>
            <h1 onClick={onTitleClick} className="text-xl font-black text-white">{title}</h1>
        </header>
    );
};

export default PageHeader;
