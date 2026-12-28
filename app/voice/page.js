'use client';

import { useState, useRef, useEffect } from 'react';

const VOICE_API_BASE = 'https://akd-saas-backend.onrender.com';

const LANGUAGES = {
  hi: { code: 'hi-IN', tx: 'hi', label: 'हिन्दी (Hindi)', short: 'Hindi', welcome: 'नमस्ते! BS Sangnex AI सहायक में आपका स्वागत है। आपको कौन सा प्रोडक्ट चाहिए?', quantity: 'बहुत बढ़िया! आपको इसकी कितनी मात्रा चाहिए? जैसे 100 पीस या 500 किलो।', city: 'डिलीवरी किस शहर या राज्य में चाहिए?', name: 'आपका शुभ नाम क्या है?', phone: 'कृपया अपना WhatsApp या मोबाइल नंबर बताएं ताकि हम कोटेशन भेज सकें।', done: 'धन्यवाद! आपकी इन्क्वायरी सेव हो गई है। नीचे बटन दबाकर WhatsApp पर भेजें।', placeholder: 'यहाँ लिखें या माइक दबाएं...', tapMic: 'माइक दबाएं और बोलें', listening: 'सुन रहा हूँ... बोलिए', speaking: 'AI बोल रहा है...', send: 'भेजें' },
  hinglish: { code: 'hi-IN', tx: 'hi', label: 'Hinglish (हिं + Eng)', short: 'Hinglish', welcome: 'Namaste! BS Sangnex AI Assistant mein aapka swagat hai. Aapko kaunsa product chahiye?', quantity: 'Bahut badhiya! Aapko iski kitni quantity chahiye? Jaise 100 pieces ya 500 kg.', city: 'Delivery kis city ya state mein chahiye?', name: 'Aapka shubh naam kya hai?', phone: 'Aapka WhatsApp ya mobile number bata dijiye taaki quotation bhej sakein.', done: 'Dhanyavaad! Aapki enquiry note ho gayi hai. Neeche button dabakar WhatsApp par bhej dijiye.', placeholder: 'Type karein ya Mic dabayein...', tapMic: 'Mic dabayein aur bolein', listening: 'Sun raha hoon... boliye', speaking: 'AI bol raha hai...', send: 'Send' },
  en: { code: 'en-IN', tx: 'en', label: 'English (India)', short: 'English', welcome: 'Welcome to BS Sangnex AI Assistant! Which product are you looking for?', quantity: 'Great! How much quantity do you need? For example, 100 pieces or 500 kg.', city: 'Which city or state do you need delivery in?', name: 'May I know your name?', phone: 'Please share your WhatsApp or mobile number so we can send your quotation.', done: 'Thank you! Your enquiry is saved. Tap the button below to send it on WhatsApp.', placeholder: 'Type here or tap Mic...', tapMic: 'Tap Mic & speak', listening: 'Listening... speak now', speaking: 'AI is speaking...', send: 'Send' },
  ta: { code: 'ta-IN', tx: 'ta', label: 'தமிழ் (Tamil)', short: 'Tamil', welcome: 'வணக்கம்! BS Sangnex AI-க்கு வரவேற்கிறோம். உங்களுக்கு எந்த பொருள் வேண்டும்?', quantity: 'நன்று! உங்களுக்கு எவ்வளவு அளவு வேண்டும்? உதாரணமாக 100 எண்ணிக்கை அல்லது 500 கிலோ.', city: 'டெலிவரி எந்த நகரம் அல்லது மாநிலத்தில் வேண்டும்?', name: 'உங்கள் பெயர் என்ன?', phone: 'விலைப்பட்டியல் அனுப்ப உங்கள் WhatsApp அல்லது மொபைல் எண்ணைக் கூறவும்.', done: 'நன்றி! உங்கள் விசாரணை பதிவு செய்யப்பட்டது. கீழே உள்ள பொத்தானை அழுத்தி WhatsApp-இல் அனுப்பவும்.', placeholder: 'இங்கே தட்டச்சு செய்யவும்...', tapMic: 'மைக் அழுத்தி பேசுங்கள்', listening: 'கேட்கிறேன்... பேசுங்கள்', speaking: 'AI பேசுகிறது...', send: 'அனுப்பு' },
  te: { code: 'te-IN', tx: 'te', label: 'తెలుగు (Telugu)', short: 'Telugu', welcome: 'నమస్కారం! BS Sangnex AI కి స్వాగతం. మీకు ఏ ప్రోడక్ట్ కావాలి?', quantity: 'చాలా బాగుంది! మీకు ఎంత పరిమాణం కావాలి? ఉదాహరణకు 100 పీసులు లేదా 500 కిలోలు.', city: 'డెలివరీ ఏ నగరం లేదా రాష్ట్రంలో కావాలి?', name: 'మీ పేరు ఏమిటి?', phone: 'కొటేషన్ పంపడానికి దయచేసి మీ WhatsApp లేదా మొబైల్ నంబర్ చెప్పండి.', done: 'ధన్యవాదాలు! మీ ఎంక్వైరీ నమోదు చేయబడింది. కింది బటన్ నొక్కి WhatsApp లో పంపండి.', placeholder: 'ఇక్కడ టైప్ చేయండి...', tapMic: 'మైక్ నొక్కి మాట్లాడండి', listening: 'వింటున్నాను... మాట్లాడండి', speaking: 'AI మాట్లాడుతోంది...', send: 'పంపండి' },
  kn: { code: 'kn-IN', tx: 'kn', label: 'ಕನ್ನಡ (Kannada)', short: 'Kannada', welcome: 'ನಮಸ್ಕಾರ! BS Sangnex AI ಗೆ ಸ್ವಾಗತ. ನಿಮಗೆ ಯಾವ ಉತ್ಪನ್ನ ಬೇಕು?', quantity: 'ತುಂಬಾ ಒಳ್ಳೆಯದು! ನಿಮಗೆ ಎಷ್ಟು ಪ್ರಮಾಣ ಬೇಕು? ಉದಾಹರಣೆಗೆ 100 ಪೀಸ್ ಅಥವಾ 500 ಕೆಜಿ.', city: 'ಡೆಲಿವರಿ ಯಾವ ನಗರ ಅಥವಾ ರಾಜ್ಯದಲ್ಲಿ ಬೇಕು?', name: 'ನಿಮ್ಮ ಹೆಸರೇನು?', phone: 'ಕೊಟೇಶನ್ ಕಳುಹಿಸಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ WhatsApp ಅಥವಾ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸಿ.', done: 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ವಿಚಾರಣೆಯನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ. ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ WhatsApp ನಲ್ಲಿ ಕಳುಹಿಸಿ.', placeholder: 'ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...', tapMic: 'ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ', listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ... ಮಾತನಾಡಿ', speaking: 'AI ಮಾತನಾಡುತ್ತಿದೆ...', send: 'ಕಳುಹಿಸಿ' },
  ml: { code: 'ml-IN', tx: 'ml', label: 'മലയാളം (Malayalam)', short: 'Malayalam', welcome: 'നമസ്കാരം! BS Sangnex AI-ലേക്ക് സ്വാഗതം. നിങ്ങൾക്ക് ഏത് ഉൽപ്പന്നമാണ് വേണ്ടത്?', quantity: 'വളരെ നല്ലത്! നിങ്ങൾക്ക് എത്ര അളവാണ് വേണ്ടത്? ഉദാഹരണത്തിന് 100 പീസ് അല്ലെങ്കിൽ 500 കിലോ.', city: 'ഡെലിവറി ഏത് നഗരത്തിലോ സംസ്ഥാനത്തിലോ ആണ് വേണ്ടത്?', name: 'നിങ്ങളുടെ പേര് എന്താണ്?', phone: 'കൊട്ടേഷൻ അയയ്ക്കാൻ ദയവായി നിങ്ങളുടെ WhatsApp അല്ലെങ്കിൽ മൊബൈൽ നമ്പർ പറയുക.', done: 'നന്ദി! നിങ്ങളുടെ അന്വേഷണം രേഖപ്പെടുത്തിയിട്ടുണ്ട്. താഴെയുള്ള ബട്ടൺ അമർത്തി WhatsApp-ൽ അയയ്ക്കുക.', placeholder: 'ഇവിടെ ടൈപ്പ് ചെയ്യുക...', tapMic: 'മൈക്ക് അമർത്തി സംസാരിക്കുക', listening: 'കേൾക്കുന്നു... സംസാരിക്കുക', speaking: 'AI സംസാരിക്കുന്നു...', send: 'അയയ്ക്കുക' },
  mr: { code: 'mr-IN', tx: 'mr', label: 'मराठी (Marathi)', short: 'Marathi', welcome: 'नमस्कार! BS Sangnex AI मध्ये आपले स्वागत आहे. आपल्याला कोणते उत्पादन हवे आहे?', quantity: 'छान! आपल्याला किती प्रमाण हवे आहे? जसे की 100 नग किंवा 500 किलो.', city: 'डिलिव्हरी कोणत्या शहरात किंवा राज्यात हवी आहे?', name: 'आपले पूर्ण नाव काय आहे?', phone: 'कोटेशन पाठवण्यासाठी कृपया आपला WhatsApp किंवा मोबाईल नंबर सांगा.', done: 'धन्यवाद! आपली चौकशी नोंदवली गेली आहे. खालील बटणावर क्लिक करून WhatsApp वर पाठवा.', placeholder: 'येथे लिहा किंवा माइक दाबा...', tapMic: 'माइक दाबा आणि बोला', listening: 'ऐकत आहे... बोला', speaking: 'AI बोलत आहे...', send: 'पाठवा' },
  gu: { code: 'gu-IN', tx: 'gu', label: 'ગુજરાતી (Gujarati)', short: 'Gujarati', welcome: 'નમસ્તે! BS Sangnex AI માં આપનું સ્વાગત છે. તમને કઈ પ્રોડક્ટ જોઈએ છે?', quantity: 'ખૂબ સરસ! તમને કેટલી ક્વોન્ટિટી જોઈએ છે? જેમ કે 100 પીસ કે 500 કિલો.', city: 'ડિલિવરી કયા શહેર અથવા રાજ્યમાં જોઈએ છે?', name: 'તમારું શુભ નામ શું છે?', phone: 'ક્વોટેશન મોકલવા માટે તમારો WhatsApp અથવા મોબાઇલ નંબર જણાવો.', done: 'આભાર! તમારી ઇન્ક્વાયરી નોંધાઈ ગઈ છે. નીચેના બટન પર ક્લિક કરીને WhatsApp પર મોકલો.', placeholder: 'અહીં લખો અથવા માઇક દબાવો...', tapMic: 'માઇક દબાવો અને બોલો', listening: 'સાંભળી રહ્યો છું... બોલો', speaking: 'AI બોલી રહ્યું છે...', send: 'મોકલો' },
  bn: { code: 'bn-IN', tx: 'bn', label: 'বাংলা (Bengali)', short: 'Bengali', welcome: 'নমস্কার! BS Sangnex AI-তে স্বাগতম। আপনার কোন প্রোডাক্ট প্রয়োজন?', quantity: 'খুব ভালো! আপনার কত পরিমাণ লাগবে? যেমন 100 পিস বা 500 কেজি।', city: 'ডেলিভারি কোন শহর বা রাজ্যে লাগবে?', name: 'আপনার নাম কী?', phone: 'কোটেশন পাঠানোর জন্য অনুগ্রহ করে আপনার WhatsApp বা মোবাইল নম্বর দিন।', done: 'ধন্যবাদ! আপনার ইনকোয়ারি নোট করা হয়েছে। নিচের বাটনে ক্লিক করে WhatsApp-এ পাঠান।', placeholder: 'এখানে লিখুন বা মাইক চাপুন...', tapMic: 'মাইক চাপুন এবং বলুন', listening: 'শুনছি... বলুন', speaking: 'AI বলছে...', send: 'পাঠান' },
  pa: { code: 'pa-IN', tx: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)', short: 'Punjabi', welcome: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! BS Sangnex AI ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਤੁਹਾਨੂੰ ਕਿਹੜਾ ਪ੍ਰੋਡਕਟ ਚਾਹੀਦਾ ਹੈ?', quantity: 'ਬਹੁਤ ਵਧੀਆ! ਤੁਹਾਨੂੰ ਇਸਦੀ ਕਿੰਨੀ ਮਾਤਰਾ ਚਾਹੀਦੀ ਹੈ? ਜਿਵੇਂ 100 ਪੀਸ ਜਾਂ 500 ਕਿਲੋ।', city: 'ਡਿਲੀਵਰੀ ਕਿਸ ਸ਼ਹਿਰ ਜਾਂ ਰਾਜ ਵਿੱਚ ਚਾਹੀਦੀ ਹੈ?', name: 'ਤੁਹਾਡਾ ਨਾਮ ਕੀ ਹੈ?', phone: 'ਕੋਟੇਸ਼ਨ ਭੇਜਣ ਲਈ ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ WhatsApp ਜਾਂ ਮੋਬਾਈਲ ਨੰਬਰ ਦੱਸੋ।', done: 'ਧੰਨਵਾਦ! ਤੁਹਾਡੀ ਇਨਕੁਆਇਰੀ ਨੋਟ ਹੋ ਗਈ ਹੈ। ਹੇਠਾਂ ਬਟਨ ਦਬਾ ਕੇ WhatsApp ਤੇ ਭੇਜੋ।', placeholder: 'ਇੱਥੇ ਲਿਖੋ ਜਾਂ ਮਾਈਕ ਦਬਾਓ...', tapMic: 'ਮਾਈਕ ਦਬਾਓ ਅਤੇ ਬੋਲੋ', listening: 'ਸੁਣ ਰਿਹਾ ਹਾਂ... ਬੋਲੋ', speaking: 'AI ਬੋਲ ਰਿਹਾ ਹੈ...', send: 'ਭੇਜੋ' },
};

const STEPS = ['product', 'quantity', 'city', 'name', 'phone', 'done'];

function mapLangCodeToKey(code) {
  if (!code) return null;
  const clean = String(code).toLowerCase();
  if (clean.startsWith('hi')) return 'hi';
  if (clean.startsWith('en')) return 'en';
  if (clean.startsWith('ta')) return 'ta';
  if (clean.startsWith('te')) return 'te';
  if (clean.startsWith('kn')) return 'kn';
  if (clean.startsWith('ml')) return 'ml';
  if (clean.startsWith('mr')) return 'mr';
  if (clean.startsWith('gu')) return 'gu';
  if (clean.startsWith('bn')) return 'bn';
  if (clean.startsWith('pa')) return 'pa';
  return null;
}

async function translateText(text, sourceLangKey, targetLangKey) {
  const sl = LANGUAGES[sourceLangKey]?.tx || 'auto';
  const tl = LANGUAGES[targetLangKey]?.tx || 'en';
  if (!text.trim() || sl === tl) return text;
  try {
    const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`);
    if (res.ok) {
      const data = await res.json();
      const out = data?.[0]?.map((i) => i?.[0] || '').join('');
      if (out) return out;
    }
  } catch (e) {}
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sl}|${tl}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.responseData?.translatedText) return data.responseData.translatedText;
    }
  } catch (e) {}
  return text;
}

export default function VoiceAssistantPage() {
  const [mode, setMode] = useState('translator');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const recognitionRef = useRef(null);

  // Live Backend Seller Context (?seller=sharma-traders)
  const [sellerId, setSellerId] = useState('');
  const [sellerInfo, setSellerInfo] = useState(null);
  const [crmSyncStatus, setCrmSyncStatus] = useState('idle'); // idle | saving | saved | error
  const callStartedAtRef = useRef(0);
  const messagesRef = useRef([]);

  // Enquiry mode
  const [lang, setLang] = useState('hi');
  const [started, setStarted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [autoMic, setAutoMic] = useState(true);
  const [lead, setLead] = useState({ product: '', quantity: '', city: '', name: '', phone: '' });
  const autoMicRef = useRef(autoMic);
  const langRef = useRef(lang);
  const stepIndexRef = useRef(stepIndex);
  const chatEndRef = useRef(null);

  // 2-Way Translator mode
  const [buyerLang, setBuyerLang] = useState('ta');
  const [supplierLang, setSupplierLang] = useState('hi');
  const [activeSpeaker, setActiveSpeaker] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [txInput, setTxInput] = useState('');
  const [txLogs, setTxLogs] = useState([]);
  const txEndRef = useRef(null);

  useEffect(() => { autoMicRef.current = autoMic; }, [autoMic]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { stepIndexRef.current = stepIndex; }, [stepIndex]);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { txEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [txLogs]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      setMicSupported(false);
    }

    // Read ?seller=ID from URL & load seller config from live Render backend
    const params = new URLSearchParams(window.location.search);
    const sid = (params.get('seller') || '').trim();
    if (sid) {
      setSellerId(sid);
      setMode('enquiry');
      fetch(`${VOICE_API_BASE}/api/voice/session?seller=${encodeURIComponent(sid)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.company_name) {
            setSellerInfo(data);
            const mapped = mapLangCodeToKey(data.language);
            if (mapped) setLang(mapped);
          }
        })
        .catch(() => {});
    }

    return () => stopAllAudio();
  }, []);

  const stopAllAudio = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (e) {}
    }
    setIsListening(false);
    setIsSpeaking(false);
    setActiveSpeaker(null);
  };

  const speakText = (text, langKey, onEndCb = null) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      if (onEndCb) onEndCb();
      return;
    }
    window.speechSynthesis.cancel();
    const cfg = LANGUAGES[langKey] || LANGUAGES.hi;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = cfg.code;
    u.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.toLowerCase() === cfg.code.toLowerCase()) || voices.find((v) => v.lang.toLowerCase().startsWith(cfg.code.slice(0, 2).toLowerCase()));
    if (match) u.voice = match;
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => { setIsSpeaking(false); if (onEndCb) onEndCb(); };
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
  };

  const saveCallToBackend = async (finalLead, finalMessages, activeLang) => {
    if (!sellerId) return;
    setCrmSyncStatus('saving');
    try {
      const durationSec = callStartedAtRef.current
        ? Math.max(5, Math.round((Date.now() - callStartedAtRef.current) / 1000))
        : 30;
      const transcript = finalMessages.map((m) => ({
        role: m.role === 'user' ? 'buyer' : 'ai',
        text: m.text
      }));
      const resp = await fetch(`${VOICE_API_BASE}/api/voice/log-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: sellerId,
          caller_name: finalLead.name || 'Voice AI Caller',
          caller_phone: finalLead.phone || '',
          channel: 'web_ai',
          duration_sec: durationSec,
          buyer_lang: LANGUAGES[activeLang]?.tx || 'hi',
          transcript
        })
      });
      if (resp.ok) {
        setCrmSyncStatus('saved');
      } else {
        setCrmSyncStatus('error');
      }
    } catch (_) {
      setCrmSyncStatus('error');
    }
  };

  const startEnquiryMic = (overrideLang) => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setMicSupported(false); return; }
    stopAllAudio();
    const cfg = LANGUAGES[overrideLang || langRef.current] || LANGUAGES.hi;
    const r = new SR();
    r.lang = cfg.code;
    r.interimResults = false;
    r.onstart = () => setIsListening(true);
    r.onend = () => setIsListening(false);
    r.onerror = () => setIsListening(false);
    r.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript?.trim();
      if (t) handleUserReply(t);
    };
    recognitionRef.current = r;
    try { r.start(); } catch (e) { setIsListening(false); }
  };

  const startConversation = (selectedLang = lang) => {
    stopAllAudio();
    const cfg = LANGUAGES[selectedLang] || LANGUAGES.hi;
    const welcomeText = sellerInfo?.greeting
      || (sellerInfo?.company_name
        ? cfg.welcome.replace(/BS Sangnex AI|BS Sangnex/g, sellerInfo.company_name)
        : cfg.welcome);
    callStartedAtRef.current = Date.now();
    setCrmSyncStatus('idle');
    setStarted(true);
    setStepIndex(0);
    setLead({ product: '', quantity: '', city: '', name: '', phone: '' });
    setMessages([{ role: 'ai', text: welcomeText }]);
    speakText(welcomeText, selectedLang, () => {
      if (autoMicRef.current && stepIndexRef.current < 5) setTimeout(() => startEnquiryMic(langRef.current), 350);
    });
  };

  const handleUserReply = (rawText) => {
    const text = rawText.trim();
    const cur = stepIndexRef.current;
    if (!text || cur >= 5) return;
    const activeLang = langRef.current;
    const cfg = LANGUAGES[activeLang] || LANGUAGES.hi;
    const updatedLead = { ...lead, [STEPS[cur]]: text };
    setLead(updatedLead);
    const next = cur + 1;
    stepIndexRef.current = next;
    setStepIndex(next);
    const reply = next === 1 ? cfg.quantity : next === 2 ? cfg.city : next === 3 ? cfg.name : next === 4 ? cfg.phone : cfg.done;
    const updatedMessages = [...messagesRef.current, { role: 'user', text }, { role: 'ai', text: reply }];
    setMessages(updatedMessages);
    setInputText('');

    if (next >= 5 && sellerId) {
      saveCallToBackend(updatedLead, updatedMessages, activeLang);
    }

    speakText(reply, activeLang, () => {
      if (autoMicRef.current && next < 5) setTimeout(() => startEnquiryMic(langRef.current), 350);
    });
  };

  const processTranslation = async (speaker, rawText) => {
    const text = rawText.trim();
    if (!text) return;
    const fromKey = speaker === 'buyer' ? buyerLang : supplierLang;
    const toKey = speaker === 'buyer' ? supplierLang : buyerLang;
    setIsTranslating(true);
    const translated = await translateText(text, fromKey, toKey);
    setIsTranslating(false);
    setTxLogs((prev) => [...prev, { id: Date.now(), speaker, fromKey, toKey, original: text, translated }]);
    setTxInput('');
    speakText(translated, toKey);
  };

  const startTranslatorMic = (speaker) => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setMicSupported(false); return; }
    if (isListening && activeSpeaker === speaker) { stopAllAudio(); return; }
    stopAllAudio();
    const fromKey = speaker === 'buyer' ? buyerLang : supplierLang;
    const r = new SR();
    r.lang = (LANGUAGES[fromKey] || LANGUAGES.hi).code;
    r.interimResults = false;
    r.onstart = () => { setIsListening(true); setActiveSpeaker(speaker); };
    r.onend = () => { setIsListening(false); setActiveSpeaker(null); };
    r.onerror = () => { setIsListening(false); setActiveSpeaker(null); };
    r.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript?.trim();
      if (t) processTranslation(speaker, t);
    };
    recognitionRef.current = r;
    try { r.start(); } catch (e) { setIsListening(false); setActiveSpeaker(null); }
  };

  const swapLanguages = () => {
    stopAllAudio();
    setBuyerLang(supplierLang);
    setSupplierLang(buyerLang);
  };

  const cfg = LANGUAGES[lang] || LANGUAGES.hi;
  const isDone = stepIndex >= 5;
  const enquiryWa = encodeURIComponent(`${sellerInfo?.company_name ? sellerInfo.company_name + ' — ' : ''}New Voice Enquiry [${cfg.label}]:\nProduct: ${lead.product}\nQuantity: ${lead.quantity}\nCity: ${lead.city}\nName: ${lead.name}\nPhone: ${lead.phone}\n\n⚡ _Powered by BS Sangnex AI CRM_`);
  const txWa = encodeURIComponent(`${sellerInfo?.company_name || 'Translated Chat'} (${LANGUAGES[buyerLang].short} ↔ ${LANGUAGES[supplierLang].short}):\n\n` + txLogs.map((l) => `${l.speaker === 'buyer' ? 'Buyer' : 'Supplier'} (${LANGUAGES[l.fromKey].short}): ${l.original}\n→ ${LANGUAGES[l.toKey].short}: ${l.translated}`).join('\n\n') + '\n\n⚡ _Powered by BS Sangnex AI CRM_');

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-3 flex flex-col items-center">
      <div className="w-full max-w-md space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold text-slate-900">
                {sellerInfo?.company_name || 'BS Sangnex Voice AI'}
              </h1>
              <p className="text-xs text-slate-500">
                {sellerInfo?.company_name ? 'Powered by BS Sangnex AI CRM • 11 Languages' : 'Powered by BS Sangnex AI CRM • 11 Indian Languages'}
              </p>
            </div>
            {isSpeaking && (
              <button type="button" onClick={stopAllAudio} className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">Stop Voice</button>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button type="button" onClick={() => { stopAllAudio(); setMode('translator'); }} className={`rounded-lg py-1.5 text-xs font-semibold ${mode === 'translator' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}>2-Way Translator</button>
            <button type="button" onClick={() => { stopAllAudio(); setMode('enquiry'); }} className={`rounded-lg py-1.5 text-xs font-semibold ${mode === 'enquiry' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}>Enquiry Assistant</button>
          </div>
        </div>

        {mode === 'translator' && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm space-y-2.5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                <div>
                  <label className="block text-[11px] font-semibold text-blue-700 mb-1">Buyer Language</label>
                  <select value={buyerLang} onChange={(e) => setBuyerLang(e.target.value)} className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-2 py-2 text-xs font-medium text-slate-800">
                    {Object.entries(LANGUAGES).map(([k, i]) => <option key={k} value={k}>{i.label}</option>)}
                  </select>
                </div>
                <button type="button" onClick={swapLanguages} className="mb-0.5 h-9 w-9 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700">⇄</button>
                <div>
                  <label className="block text-[11px] font-semibold text-emerald-700 mb-1">Supplier Language</label>
                  <select value={supplierLang} onChange={(e) => setSupplierLang(e.target.value)} className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-2 py-2 text-xs font-medium text-slate-800">
                    {Object.entries(LANGUAGES).map(([k, i]) => <option key={k} value={k}>{i.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={!micSupported || isTranslating} onClick={() => startTranslatorMic('buyer')} className={`rounded-xl py-3 px-2 text-white font-semibold text-xs flex flex-col items-center gap-1 ${isListening && activeSpeaker === 'buyer' ? 'bg-red-500 animate-pulse' : 'bg-blue-600'}`}>
                  <span className="text-xl">{isListening && activeSpeaker === 'buyer' ? '■' : '🎤'}</span>
                  <span>{isListening && activeSpeaker === 'buyer' ? 'Listening...' : `Buyer (${LANGUAGES[buyerLang].short})`}</span>
                </button>
                <button type="button" disabled={!micSupported || isTranslating} onClick={() => startTranslatorMic('supplier')} className={`rounded-xl py-3 px-2 text-white font-semibold text-xs flex flex-col items-center gap-1 ${isListening && activeSpeaker === 'supplier' ? 'bg-red-500 animate-pulse' : 'bg-emerald-600'}`}>
                  <span className="text-xl">{isListening && activeSpeaker === 'supplier' ? '■' : '🎤'}</span>
                  <span>{isListening && activeSpeaker === 'supplier' ? 'Listening...' : `Supplier (${LANGUAGES[supplierLang].short})`}</span>
                </button>
              </div>

              <div className="flex gap-1.5">
                <input type="text" value={txInput} onChange={(e) => setTxInput(e.target.value)} placeholder="Ya type karke translate karein..." className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
                <button type="button" disabled={isTranslating || !txInput.trim()} onClick={() => processTranslation('buyer', txInput)} className="rounded-xl bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50">Buyer</button>
                <button type="button" disabled={isTranslating || !txInput.trim()} onClick={() => processTranslation('supplier', txInput)} className="rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50">Supplier</button>
              </div>
              {isTranslating && <p className="text-center text-xs text-blue-600 font-medium">Translating...</p>}
              {!micSupported && <p className="text-center text-xs text-amber-600">Mic support ke liye Google Chrome mein open karein.</p>}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm max-h-[45vh] overflow-y-auto space-y-2.5">
              {txLogs.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-4">Upar <strong>Buyer</strong> ya <strong>Supplier</strong> mic dabayein aur bolein — turant doosri bhasha mein translate aur bolkar sunayega.</p>
              ) : (
                txLogs.map((l) => (
                  <div key={l.id} className={`rounded-xl p-2.5 border text-xs space-y-1 ${l.speaker === 'buyer' ? 'bg-blue-50/70 border-blue-200' : 'bg-emerald-50/70 border-emerald-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`font-bold text-[11px] ${l.speaker === 'buyer' ? 'text-blue-800' : 'text-emerald-800'}`}>{l.speaker === 'buyer' ? 'Buyer' : 'Supplier'} ({LANGUAGES[l.fromKey].short} → {LANGUAGES[l.toKey].short})</span>
                      <button type="button" onClick={() => speakText(l.translated, l.toKey)} className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">🔊 Suno</button>
                    </div>
                    <p className="text-slate-500">{l.original}</p>
                    <p className="text-sm font-semibold text-slate-900">{l.translated}</p>
                  </div>
                ))
              )}
              <div ref={txEndRef} />
            </div>

            {txLogs.length > 0 && (
              <div className="flex gap-2">
                <a href={`https://wa.me/?text=${txWa}`} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl bg-green-600 py-2.5 text-center text-xs font-semibold text-white">Send Chat on WhatsApp</a>
                <button type="button" onClick={() => setTxLogs([])} className="rounded-xl bg-white border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700">Clear</button>
              </div>
            )}
          </>
        )}

        {mode === 'enquiry' && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <select value={lang} onChange={(e) => { setLang(e.target.value); if (started) startConversation(e.target.value); }} className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800">
                  {Object.entries(LANGUAGES).map(([k, i]) => <option key={k} value={k}>{i.label}</option>)}
                </select>
                <label className="flex items-center gap-1 text-xs text-slate-600 whitespace-nowrap">
                  <input type="checkbox" checked={autoMic} onChange={(e) => setAutoMic(e.target.checked)} className="accent-blue-600" />
                  Auto-Mic
                </label>
              </div>

              {!started ? (
                <button type="button" onClick={() => startConversation(lang)} className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white">Start Voice Enquiry ({cfg.short})</button>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-center gap-3">
                    <button type="button" disabled={isDone || !micSupported} onClick={() => (isListening ? stopAllAudio() : startEnquiryMic(lang))} className={`h-14 w-14 rounded-full text-2xl text-white shadow-md ${isListening ? 'bg-red-500 animate-pulse' : isDone ? 'bg-slate-300' : 'bg-blue-600'}`}>
                      {isListening ? '■' : '🎤'}
                    </button>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-slate-800">{isListening ? cfg.listening : isSpeaking ? cfg.speaking : isDone ? 'Completed!' : cfg.tapMic}</p>
                      <button type="button" onClick={() => startConversation(lang)} className="text-xs text-blue-600 underline">Restart</button>
                    </div>
                  </div>
                  {!isDone && (
                    <form onSubmit={(e) => { e.preventDefault(); handleUserReply(inputText); }} className="flex gap-2">
                      <input type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder={cfg.placeholder} className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                      <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">{cfg.send}</button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {started && (
              <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm max-h-[42vh] overflow-y-auto space-y-2">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-800'}`}>{m.text}</div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            )}

            {isDone && (
              <div className="bg-green-50 rounded-2xl border border-green-200 p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-green-900">Enquiry Summary</h2>
                  {sellerId && (
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${crmSyncStatus === 'saved' ? 'bg-emerald-200 text-emerald-900' : crmSyncStatus === 'saving' ? 'bg-blue-100 text-blue-800' : crmSyncStatus === 'error' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                      {crmSyncStatus === 'saved' ? '✓ Saved to CRM' : crmSyncStatus === 'saving' ? 'Saving...' : crmSyncStatus === 'error' ? 'Sync Pending' : ''}
                    </span>
                  )}
                </div>
                <div className="text-xs text-green-900 space-y-1">
                  <p><strong>Language:</strong> {cfg.label}</p>
                  <p><strong>Product:</strong> {lead.product}</p>
                  <p><strong>Quantity:</strong> {lead.quantity}</p>
                  <p><strong>City:</strong> {lead.city}</p>
                  <p><strong>Name:</strong> {lead.name}</p>
                  <p><strong>Phone:</strong> {lead.phone}</p>
                </div>
                <a href={`https://wa.me/?text=${enquiryWa}`} target="_blank" rel="noopener noreferrer" className="block w-full rounded-xl bg-green-600 py-2.5 text-center text-sm font-semibold text-white">Send on WhatsApp</a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
