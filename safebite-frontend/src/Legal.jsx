import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getLanguage } from './utils/lang';

const EMAIL = 'aabhishekjain53@gmail.com';

// Keep this in step with what the code really does. Raise CONSENT_VERSION in the backend when people must agree again.
const PAGES = {
    privacy: {
        title: { en: 'Privacy policy', hi: 'प्राइवेसी पॉलिसी' },
        sections: {
            en: [
                ['Who we are', ['HealthyBite is run by PixelStack, India. PixelStack decides how your data is used and is responsible for it.']],
                ['What we save', [
                    'Your family list: names, age group, allergies, diet and what each person wants to have less of.',
                    'Your food log: products you marked with "I ate this", the time and the result. When you add something new, entries older than 90 days are removed.',
                    'The things you keep on your "At home" list and their expiry dates.',
                    'Your reviews, the mistakes you report and the product labels you add.',
                    'A random ID and key for each phone, so that only you can open your list. If you allow notifications, also a notification address for the phone.',
                    'If you sign in: your Google account ID. We do not ask Google for your contacts, mail or files.',
                    'The date when you agreed to this policy, and when you confirmed that you are the parent or guardian of someone under 18.'
                ]],
                ['What stays on your phone', ['Your last five scans, the product you are comparing and your language. The camera picture for a barcode is only read on your phone. We do not receive it.']],
                ['Why we use it', ['To check food for the people on your list, show your last days, keep your list when you change phones, and correct product data. We do not sell your data, show ads or use it for advertising profiles.']],
                ['What others can see', ['Reviews are public and show the name from your profile. Your allergies, family list and food log are never public.']],
                ['Who helps us run the app', [
                    'Google Firebase: sign-in and notifications. When you sign in, Google keeps your email address, name and photo in our Firebase project.',
                    'Render (our server, in Singapore), MongoDB (our database) and Vercel (this website). Your data can therefore be stored outside India.',
                    'Google Gemini: if you photograph a label, this AI reads the photo. We send only the photo, never your name or allergies, and we do not keep it. Google can keep it for a limited time, normally up to 55 days, to check for misuse or if the law requires it. It does not use it to improve its products.',
                    'Open Food Facts: we ask it about a barcode without saying who asked. Your phone loads product pictures from it, and fonts from Google, so they can see your internet address.'
                ]],
                ['Children', ['HealthyBite accounts are for people who are 18 or older. Only a parent or legal guardian may add someone under 18. We use their details only to check food, and never to track or advertise to them.']],
                ['Your choices', [
                    'See and correct your data on the "My family" page.',
                    'Download all of it there with "Download my data".',
                    'Delete all of it there with "Delete my data". It is removed from our database right away. This also takes back your consent.',
                    'You can use the app and scan without adding any details.'
                ]],
                ['How long we keep it', ['Until you delete it. We also make safety copies of the database in case something breaks. Deleted data can stay in those copies until newer ones replace them, normally within 30 days.']],
                ['Safety', ['Connections are encrypted and each phone needs its own secret key. No system is perfectly safe. If your data is ever exposed, we will tell you and the authorities as the law requires.']],
                ['Questions and complaints', ['Write to PixelStack at the email address below. If our answer does not help, you can complain to the Data Protection Board of India.']]
            ],
            hi: [
                ['हम कौन हैं', ['HealthyBite को PixelStack, भारत चलाता है। आपके डेटा का इस्तेमाल कैसे हो, यह PixelStack तय करता है और इसके लिए ज़िम्मेदार है।']],
                ['हम क्या सेव करते हैं', [
                    'आपके परिवार की सूची: नाम, उम्र का वर्ग, एलर्जी, खान-पान और किसे क्या कम खाना है।',
                    'आपके खाने का रिकॉर्ड: जिन चीज़ों पर आपने "मैंने खाया" दबाया, समय और नतीजा। नई चीज़ जोड़ने पर 90 दिन से पुराना रिकॉर्ड हट जाता है।',
                    'आपकी "घर में" सूची की चीज़ें और उनकी एक्सपायरी तारीख।',
                    'आपके रिव्यू, आपकी बताई गलतियां और आपके जोड़े गए लेबल।',
                    'हर फ़ोन के लिए एक रैंडम ID और कुंजी, ताकि आपकी सूची सिर्फ़ आप खोल सकें। नोटिफ़िकेशन की अनुमति देने पर फ़ोन का नोटिफ़िकेशन पता भी।',
                    'साइन इन करने पर: आपकी Google खाता ID। हम Google से आपके संपर्क, मेल या फ़ाइलें नहीं मांगते।',
                    'वह तारीख जब आपने यह पॉलिसी मानी, और जब आपने बताया कि आप 18 साल से कम उम्र वाले के माता-पिता या अभिभावक हैं।'
                ]],
                ['आपके फ़ोन पर क्या रहता है', ['आपके पिछले पांच स्कैन, तुलना वाला प्रोडक्ट और आपकी भाषा। बारकोड के लिए कैमरे की तस्वीर सिर्फ़ आपके फ़ोन पर पढ़ी जाती है। वह हमारे पास नहीं आती।']],
                ['हम इसका इस्तेमाल क्यों करते हैं', ['आपकी सूची के लोगों के लिए खाने की जांच करने, पिछले दिन दिखाने, फ़ोन बदलने पर सूची बचाने और प्रोडक्ट की जानकारी सुधारने के लिए। हम आपका डेटा नहीं बेचते, विज्ञापन नहीं दिखाते और विज्ञापन के लिए इसका इस्तेमाल नहीं करते।']],
                ['दूसरे क्या देख सकते हैं', ['रिव्यू सबको दिखते हैं और उनमें आपकी प्रोफ़ाइल का नाम होता है। आपकी एलर्जी, परिवार की सूची और खाने का रिकॉर्ड कभी सार्वजनिक नहीं होते।']],
                ['ऐप चलाने में कौन मदद करता है', [
                    'Google Firebase: साइन इन और नोटिफ़िकेशन। साइन इन करने पर Google आपका ईमेल, नाम और फ़ोटो हमारे Firebase प्रोजेक्ट में रखता है।',
                    'Render (हमारा सर्वर, सिंगापुर में), MongoDB (हमारा डेटाबेस) और Vercel (यह वेबसाइट)। इसलिए आपका डेटा भारत के बाहर भी रखा जा सकता है।',
                    'Google Gemini: अगर आप लेबल की फ़ोटो लेते हैं, तो यह AI फ़ोटो पढ़ता है। हम सिर्फ़ फ़ोटो भेजते हैं, आपका नाम या एलर्जी कभी नहीं, और फ़ोटो अपने पास नहीं रखते। Google गलत इस्तेमाल की जांच या कानून के लिए इसे सीमित समय, आम तौर पर 55 दिन तक, रख सकता है। वह इसे अपने प्रोडक्ट सुधारने के लिए इस्तेमाल नहीं करता।',
                    'Open Food Facts: हम इससे बारकोड की जानकारी लेते हैं, यह बताए बिना कि किसने पूछा। आपका फ़ोन प्रोडक्ट की तस्वीरें इससे और फ़ॉन्ट Google से लेता है, इसलिए वे आपका इंटरनेट पता देख सकते हैं।'
                ]],
                ['बच्चे', ['HealthyBite खाता 18 साल या ज़्यादा उम्र वालों के लिए है। 18 साल से कम उम्र वाले को सिर्फ़ माता-पिता या कानूनी अभिभावक जोड़ सकते हैं। उनकी जानकारी सिर्फ़ खाने की जांच के लिए है, उन पर नज़र रखने या विज्ञापन के लिए नहीं।']],
                ['आपके अधिकार', [
                    '"मेरा परिवार" पेज पर अपना डेटा देखें और ठीक करें।',
                    'वहीं "मेरा डेटा डाउनलोड करें" से सब डाउनलोड करें।',
                    'वहीं "मेरा डेटा हटाएं" से सब हटाएं। यह हमारे डेटाबेस से तुरंत हट जाता है। इससे आपकी सहमति भी वापस हो जाती है।',
                    'कोई जानकारी जोड़े बिना भी आप ऐप और स्कैन इस्तेमाल कर सकते हैं।'
                ]],
                ['हम इसे कब तक रखते हैं', ['जब तक आप इसे न हटाएं। कुछ खराब होने की स्थिति के लिए हम डेटाबेस की सुरक्षा कॉपी भी बनाते हैं। हटाया गया डेटा उन कॉपी में तब तक रह सकता है जब तक नई कॉपी उनकी जगह न ले ले, आम तौर पर 30 दिन के अंदर।']],
                ['सुरक्षा', ['कनेक्शन एन्क्रिप्टेड हैं और हर फ़ोन की अपनी गुप्त कुंजी है। कोई भी सिस्टम पूरी तरह सुरक्षित नहीं होता। आपका डेटा कभी लीक हुआ तो हम कानून के अनुसार आपको और अधिकारियों को बताएंगे।']],
                ['सवाल और शिकायत', ['नीचे दिए ईमेल पर PixelStack को लिखें। हमारे जवाब से मदद न मिले तो आप भारत के डेटा संरक्षण बोर्ड से शिकायत कर सकते हैं।']]
            ]
        }
    },
    terms: {
        title: { en: 'Terms of use', hi: 'इस्तेमाल की शर्तें' },
        sections: {
            en: [
                ['What HealthyBite is', ['HealthyBite, run by PixelStack, helps you read food labels. It is not medical advice and does not replace a doctor or dietitian.']],
                ['Always check the pack', ['Our product data can be wrong, incomplete or old, and recipes change. If someone has an allergy, always read the pack before eating, even when the app says "Looks OK".']],
                ['Your account', ['You must be 18 or older. Add someone under 18 only if you are their parent or legal guardian. Give correct details, because the answers depend on them.']],
                ['Reviews and reports', ['Be honest and polite. Do not post private information, insults, advertising or anything illegal. We may remove such posts.']],
                ['Fair use', ['Do not try to break into the app, overload it or copy its data in bulk.']],
                ['Product data', ['Much of our product data comes from Open Food Facts under the Open Database License (ODbL). We are not connected to the brands shown, and their names belong to them.']],
                ['Changes and law', ['The app is free and may change or stop. Indian law applies. Nothing here takes away the rights you have by law.']]
            ],
            hi: [
                ['HealthyBite क्या है', ['PixelStack का HealthyBite आपको खाने के लेबल पढ़ने में मदद करता है। यह डॉक्टरी सलाह नहीं है और डॉक्टर या डाइटीशियन की जगह नहीं लेता।']],
                ['हमेशा पैकेट देखें', ['हमारी जानकारी गलत, अधूरी या पुरानी हो सकती है और रेसिपी बदलती रहती है। किसी को एलर्जी हो तो खाने से पहले हमेशा पैकेट पढ़ें, चाहे ऐप "ठीक लगता है" कहे।']],
                ['आपका खाता', ['आपकी उम्र 18 साल या ज़्यादा होनी चाहिए। 18 साल से कम उम्र वाले को तभी जोड़ें जब आप उनके माता-पिता या कानूनी अभिभावक हों। सही जानकारी दें, क्योंकि जवाब उसी पर निर्भर हैं।']],
                ['रिव्यू और रिपोर्ट', ['सच और शालीनता से लिखें। निजी जानकारी, गाली, विज्ञापन या गैरकानूनी चीज़ें न डालें। हम ऐसी पोस्ट हटा सकते हैं।']],
                ['सही इस्तेमाल', ['ऐप में सेंध लगाने, उस पर ज़्यादा बोझ डालने या बड़ी मात्रा में डेटा कॉपी करने की कोशिश न करें।']],
                ['प्रोडक्ट की जानकारी', ['हमारी काफ़ी जानकारी Open Food Facts से Open Database License (ODbL) के तहत आती है। हम दिखाए गए ब्रांड से जुड़े नहीं हैं, और उनके नाम उन्हीं के हैं।']],
                ['बदलाव और कानून', ['ऐप मुफ़्त है और बदल या बंद हो सकता है। भारत का कानून लागू होगा। यहां लिखी कोई बात आपके कानूनी अधिकार कम नहीं करती।']]
            ]
        }
    }
};

const Legal = ({ page }) => {
    const navigate = useNavigate();
    const lang = getLanguage() === 'hi' ? 'hi' : 'en';
    const t = (en, hi) => (lang === 'hi' ? hi : en);
    const { title, sections } = PAGES[page];

    return (
        <div className="min-h-full bg-[#0A0A0A] p-3 pb-10 max-w-md mx-auto">
            <div className="flex items-center gap-2">
                {/* Opened in its own tab there is no page to go back to */}
                <button onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))} aria-label={t('Back', 'वापस')} className="p-3 text-white"><ArrowLeft size={22} /></button>
                <h1 className="text-lg font-black text-white">{title[lang]}</h1>
            </div>
            <p className="text-sm text-gray-400 px-3 mb-4">{t('Updated 28 December 2026', '28 दिसंबर 2026 को अपडेट किया गया')}</p>
            <div className="space-y-5 px-3">
                {sections[lang].map(([heading, lines]) => (
                    <section key={heading}>
                        <h2 className="text-base font-bold text-white mb-1">{heading}</h2>
                        {lines.length === 1
                            ? <p className="text-sm text-gray-300 leading-relaxed">{lines[0]}</p>
                            : <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300 leading-relaxed">{lines.map(line => <li key={line}>{line}</li>)}</ul>}
                    </section>
                ))}
                <p className="text-sm text-gray-200">{t('Contact', 'संपर्क')}: PixelStack, <a href={`mailto:${EMAIL}`} className="underline text-[#1DBF73]">{EMAIL}</a></p>
            </div>
        </div>
    );
};

export default Legal;
