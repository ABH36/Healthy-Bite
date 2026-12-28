import { ShieldAlert, AlertTriangle, ShieldCheck, HelpCircle, Info } from 'lucide-react';

// One place for how each verdict looks and reads
const VERDICTS = {
    AVOID: { en: 'Avoid', hi: 'न खाएं', icon: ShieldAlert, text: 'text-red-400', panel: 'bg-red-900/40 border-red-500/30', bar: 'bg-red-500' },
    LIMIT: { en: 'Have less', hi: 'कम खाएं', icon: AlertTriangle, text: 'text-yellow-400', panel: 'bg-yellow-900/40 border-yellow-500/30', bar: 'bg-yellow-500' },
    OK: { en: 'Looks OK', hi: 'ठीक लगता है', icon: ShieldCheck, text: 'text-[#1DBF73]', panel: 'bg-green-900/40 border-[#1DBF73]/30', bar: 'bg-[#1DBF73]' },
    UNKNOWN: { en: 'Check the pack', hi: 'पैकेट देखें', icon: HelpCircle, text: 'text-blue-300', panel: 'bg-blue-900/40 border-blue-500/30', bar: 'bg-blue-400' }
};

export const getVerdict = (status) => VERDICTS[status] || VERDICTS.UNKNOWN;

const REASONS = {
    avoid: { icon: ShieldAlert, text: 'text-red-400' },
    check: { icon: HelpCircle, text: 'text-blue-300' },
    limit: { icon: AlertTriangle, text: 'text-yellow-400' },
    info: { icon: Info, text: 'text-gray-400' },
    good: { icon: ShieldCheck, text: 'text-[#1DBF73]' }
};

export const getReasonStyle = (level) => REASONS[level] || REASONS.info;

export const NUTRIENTS = {
    sugars: { en: 'Sugar', hi: 'चीनी' },
    saturates: { en: 'Saturated fat', hi: 'सैचुरेटेड फैट' },
    salt: { en: 'Salt', hi: 'नमक' }
};

export const LEVELS = {
    high: { en: 'High', hi: 'ज़्यादा', text: 'text-red-400' },
    medium: { en: 'Medium', hi: 'मध्यम', text: 'text-yellow-400' },
    low: { en: 'Low', hi: 'कम', text: 'text-[#1DBF73]' },
    unknown: { en: 'Not known', hi: 'पता नहीं', text: 'text-gray-400' }
};
