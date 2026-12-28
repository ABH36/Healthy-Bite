import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { lang, t } from './utils/lang';
import { getVerdict } from './utils/verdict';

const STEPS = [
    [t('You scan a pack', 'आप पैकेट स्कैन करते हैं'), t('We look for it in our list and in Open Food Facts. If nobody knows it, you can photograph the label.', 'हम इसे अपनी सूची और Open Food Facts में ढूंढते हैं। न मिले तो आप लेबल की फ़ोटो ले सकते हैं।')],
    [t('We read the ingredients', 'हम सामग्री पढ़ते हैं'), t('Names, INS numbers and "may contain" warnings, plus sugar, saturated fat and salt.', 'नाम, INS नंबर और "may contain" चेतावनी, साथ में चीनी, सैचुरेटेड फैट और नमक।')],
    [t('Fixed rules decide', 'तय नियम फ़ैसला करते हैं'), t('The same rules for every brand. No AI and no company can change a result. An AI only copies the text when you photograph a label.', 'हर ब्रांड के लिए एक ही नियम। कोई AI या कंपनी नतीजा नहीं बदल सकती। AI सिर्फ़ लेबल की फ़ोटो से टेक्स्ट लिखता है।')],
    [t('Each person gets an answer', 'हर सदस्य को जवाब मिलता है'), t('Checked against the allergies, diet and goals you entered.', 'आपकी दी हुई एलर्जी, खान-पान और लक्ष्य के हिसाब से।')]
];
const MEANINGS = {
    OK: t('Nothing we know of speaks against it.', 'हमें इसके ख़िलाफ़ कुछ नहीं मिला।'),
    LIMIT: t('High in sugar, saturated fat or salt, or something you want less of.', 'चीनी, सैचुरेटेड फैट या नमक ज़्यादा है, या वह चीज़ है जो आप कम चाहते हैं।'),
    AVOID: t('Has an allergen, goes against the diet, or is high in something you watch.', 'इसमें एलर्जी वाली चीज़ है, खान-पान के ख़िलाफ़ है, या वह चीज़ ज़्यादा है जिस पर आप नज़र रखते हैं।'),
    UNKNOWN: t('We do not have enough information. Please read the pack.', 'हमारे पास पूरी जानकारी नहीं है। कृपया पैकेट पढ़ें।')
};

const About = () => {
    const navigate = useNavigate();
    return (
        <div className="p-4 pb-10 max-w-md mx-auto space-y-6">
            <div className="flex items-center gap-2">
                <button onClick={() => navigate('/')} aria-label={t('Back', 'वापस')} className="p-3 -ml-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-xl font-black text-white">{t('How we check', 'हम कैसे जांचते हैं')}</h1>
            </div>

            <ol className="space-y-4">
                {STEPS.map(([title, detail], i) => (
                    <li key={title} className="flex gap-4">
                        <span className="w-9 h-9 shrink-0 rounded-full bg-[#1DBF73] text-black font-black flex items-center justify-center">{i + 1}</span>
                        <div><h2 className="text-base font-bold text-white">{title}</h2><p className="text-sm text-gray-300">{detail}</p></div>
                    </li>
                ))}
            </ol>

            <section>
                <h2 className="text-lg font-black text-white mb-2">{t('What the answers mean', 'जवाब का मतलब')}</h2>
                <ul className="space-y-3">
                    {Object.entries(MEANINGS).map(([status, meaning]) => {
                        const verdict = getVerdict(status);
                        return (
                            <li key={status} className="flex gap-3">
                                <verdict.icon size={22} className={`${verdict.text} shrink-0`} />
                                <p className="text-sm text-gray-300"><b className={verdict.text}>{verdict[lang]}.</b> {meaning}</p>
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section className="text-sm text-gray-300 space-y-2">
                <h2 className="text-lg font-black text-white">{t('Good to know', 'जानने वाली बातें')}</h2>
                <p>{t('India has not fixed its own limits for sugar, fat and salt yet. Until then we use the limits of the UK government.', 'भारत ने अभी चीनी, फैट और नमक की अपनी सीमा तय नहीं की है। तब तक हम ब्रिटेन सरकार की सीमा इस्तेमाल करते हैं।')}</p>
                <p>{t('Every reason in a result shows its source where there is one. Labels change, so always check the pack. This is not medical advice.', 'नतीजे की हर वजह के साथ उसका स्रोत दिखता है, जहां मौजूद है। लेबल बदलते हैं, इसलिए हमेशा पैकेट देखें। यह डॉक्टरी सलाह नहीं है।')}</p>
            </section>

            <section className="flex items-center gap-4 bg-[#121212] border border-white/10 rounded-2xl p-4">
                <img src="/developer.jpg" alt="Abhishek Jain" className="w-16 h-16 rounded-full object-cover" />
                <div><p className="text-base font-bold text-white">Abhishek Jain</p><p className="text-sm text-gray-300">{t('Made HealthyBite at PixelStack, India', 'PixelStack, भारत में HealthyBite बनाया')}</p></div>
            </section>
        </div>
    );
};

export default About;
