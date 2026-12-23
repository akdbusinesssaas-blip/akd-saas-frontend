'use client';

import { useState, useRef, useEffect } from 'react';

const LANGUAGES = {
  hi: {
    code: 'hi-IN',
    tx: 'hi',
    label: 'हिन्दी (Hindi)',
    short: 'Hindi',
    welcome: 'नमस्ते! BS Sangnex AI सहायक में आपका स्वागत है। आपको कौन सा प्रोडक्ट चाहिए?',
    quantity: 'बहुत बढ़िया! आपको इसकी कितनी मात्रा चाहिए? जैसे 100 पीस या 500 किलो।',
    city: 'डिलीवरी किस शहर या राज्य में चाहिए?',
    name: 'आपका शुभ नाम क्या है?',
    phone: 'कृपया अपना WhatsApp या मोबाइल नंबर बताएं ताकि हम कोटेशन भेज सकें।',
    done: 'धन्यवाद! आपकी इन्क्वायरी सेव हो गई है। नीचे बटन दबाकर WhatsApp पर भेजें।',
    placeholder: 'यहाँ लिखें या माइक दबाएं...',
    tapMic: 'माइक दबाएं और बोलें',
    listening: 'सुन रहा हूँ... बोलिए',
    speaking: 'AI बोल रहा है...',
    send: 'भेजें',
  },
  hinglish: {
    code: 'hi-IN',
    tx: 'hi',
    label: 'Hinglish (हिं + Eng)',
    short: 'Hinglish',
    welcome: 'Namaste! BS Sangnex AI Assistant mein aapka swagat hai. Aapko kaunsa product chahiye?',
    quantity: 'Bahut badhiya! Aapko iski kitni quantity chahiye? Jaise 100 pieces ya 500 kg.',
    city: 'Delivery kis city ya state mein chahiye?',
    name: 'Aapka shubh naam kya hai?',
    phone: 'Aapka WhatsApp ya mobile number bata dijiye taaki quotation bhej sakein.',
    done: 'Dhanyavaad! Aapki enquiry note ho gayi hai. Neeche button dabakar WhatsApp par bhej dijiye.',
    placeholder: 'Type karein ya Mic dabayein...',
    tapMic: 'Mic dabayein aur bolein',
    listening: 'Sun raha hoon... boliye',
    speaking: 'AI bol raha hai...',
    send: 'Send',
  },
  en: {
    code: 'en-IN',
    tx: 'en',
    label: 'English (India)',
    short: 'English',
    welcome: 'Welcome to BS Sangnex AI Assistant! Which product are you looking for?',
    quantity: 'Great! How much quantity do you need? For example, 100 pieces or 500 kg.',
    city: 'Which city or state do you need delivery in?',
    name: 'May I know your name?',
    phone: 'Please share your WhatsApp or mobile number so we can send your quotation.',
    done: 'Thank you! Your enquiry is saved. Tap the button below to send it on WhatsApp.',
    placeholder: 'Type here or tap Mic...',
    tapMic: 'Tap Mic & speak',
    listening: 'Listening... speak now',
    speaking: 'AI is speaking...',
    send: 'Send',
  },
  ta: {
    code: 'ta-IN',
    tx: 'ta',
    label: 'தமிழ் (Tamil)',
    short: 'Tamil',
    welcome: 'வணக்கம்! BS Sangnex AI-க்கு வரவேற்கிறோம். உங்களுக்கு எந்த பொருள் வேண்டும்?',
    quantity: 'நன்று! உங்களுக்கு எவ்வளவு அளவு வேண்டும்? உதாரணமாக 100 எண்ணிக்கை அல்லது 500 கிலோ.',
    city: 'டெலிவரி எந்த நகரம் அல்லது மாநிலத்தில் வேண்டும்?',
    name: 'உங்கள் பெயர் என்ன?',
    phone: 'விலைப்பட்டியல் அனுப்ப உங்கள் WhatsApp அல்லது மொபைல் எண்ணைக் கூறவும்.',
    done: 'நன்றி! உங்கள் விசாரணை பதிவு செய்யப்பட்டது. கீழே உள்ள பொத்தானை அழுத்தி WhatsApp-இல் அனுப்பவும்.',
    placeholder: 'இங்கே தட்டச்சு செய்யவும்...',
    tapMic: 'மைக் அழுத்தி பேசுங்கள்',
    listening: 'கேட்கிறேன்... பேசுங்கள்',
    speaking: 'AI பேசுகிறது...',
    send: 'அனுப்பு',
  },
  te: {
    code: 'te-IN',
    tx: 'te',
    label: 'తెలుగు (Telugu)',
    short: 'Telugu',
    welcome: 'నమస్కారం! BS Sangnex AI కి స్వాగతం. మీకు ఏ ప్రోడక్ట్ కావాలి?',
    quantity: 'చాలా బాగుంది! మీకు ఎంత పరిమాణం కావాలి? ఉదాహరణకు 100 పీసులు లేదా 500 కిలోలు.',
    city: 'డెలివరీ ఏ నగరం లేదా రాష్ట్రంలో కావాలి?',
    name: 'మీ పేరు ఏమిటి?',
    phone: 'కొటేషన్ పంపడానికి దయచేసి మీ WhatsApp లేదా మొబైల్ నంబర్ చెప్పండి.',
    done: 'ధన్యవాదాలు! మీ ఎంక్వైరీ నమోదు చేయబడింది. కింది బటన్ నొక్కి WhatsApp లో పంపండి.',
    placeholder: 'ఇక్కడ టైప్ చేయండి...',
    tapMic: 'మైక్ నొక్కి మాట్లాడండి',
    listening: 'వింటున్నాను... మాట్లాడండి',
    speaking: 'AI మాట్లాడుతోంది...',
    send: 'పంపండి',
  },
  kn: {
    code: 'kn-IN',
    tx: 'kn',
    label: 'ಕನ್ನಡ (Kannada)',
    short: 'Kannada',
    welcome: 'ನಮಸ್ಕಾರ! BS Sangnex AI ಗೆ ಸ್ವಾಗತ. ನಿಮಗೆ ಯಾವ ಉತ್ಪನ್ನ ಬೇಕು?',
    quantity: 'ತುಂಬಾ ಒಳ್ಳೆಯದು! ನಿಮಗೆ ಎಷ್ಟು ಪ್ರಮಾಣ ಬೇಕು? ಉದಾಹರಣೆಗೆ 100 ಪೀಸ್ ಅಥವಾ 500 ಕೆಜಿ.',
    city: 'ಡೆಲಿವರಿ ಯಾವ ನಗರ ಅಥವಾ ರಾಜ್ಯದಲ್ಲಿ ಬೇಕು?',
    name: 'ನಿಮ್ಮ ಹೆಸರೇನು?',
    phone: 'ಕೊಟೇಶನ್ ಕಳುಹಿಸಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ WhatsApp ಅಥವಾ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸಿ.',
    done: 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ವಿಚಾರಣೆಯನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ. ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ WhatsApp ನಲ್ಲಿ ಕಳುಹಿಸಿ.',
    placeholder: 'ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...',
    tapMic: 'ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ',
    listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ... ಮಾತನಾಡಿ',
    speaking: 'AI ಮಾತನಾಡುತ್ತಿದೆ...',
    send: 'ಕಳುಹಿಸಿ',
  },
  ml: {
    code: 'ml-IN',
    tx: 'ml',
    label: 'മലയാളം (Malayalam)',
    short: 'Malayalam',
    welcome: 'നമസ്കാരം! BS Sangnex AI-ലേക്ക് സ്വാഗതം. നിങ്ങൾക്ക് ഏത് ഉൽപ്പന്നമാണ് വേണ്ടത്?',
    quantity: 'വളരെ നല്ലത്! നിങ്ങൾക്ക് എത്ര അളവാണ് വേണ്ടത്? ഉദാഹരണത്തിന് 100 പീസ് അല്ലെങ്കിൽ 500 കിലോ.',
    city: 'ഡെലിവറി ഏത് നഗരത്തിലോ സംസ്ഥാനത്തിലോ ആണ് വേണ്ടത്?',
    name: 'നിങ്ങളുടെ പേര് എന്താണ്?',
    phone: 'കൊട്ടേഷൻ അയയ്ക്കാൻ ദയവായി നിങ്ങളുടെ WhatsApp അല്ലെങ്കിൽ മൊബൈൽ നമ്പർ പറയുക.',
    done: 'നന്ദി! നിങ്ങളുടെ അന്വേഷണം രേഖപ്പെടുത്തിയിട്ടുണ്ട്. താഴെയുള്ള ബട്ടൺ അമർത്തി WhatsApp-ൽ അയയ്ക്കുക.',
    placeholder: 'ഇവിടെ ടൈപ്പ് ചെയ്യുക...',
    tapMic: 'മൈക്ക് അമർത്തി സംസാരിക്കുക',
    listening: 'കേൾക്കുന്നു... സംസാരിക്കുക',
    speaking: 'AI സംസാരിക്കുന്നു...',
    send: 'അയയ്ക്കുക',
  },
  mr: {
    code: 'mr-IN',
    tx: 'mr',
    label: 'मराठी (Marathi)',
    short: 'Marathi',
    welcome: 'नमस्कार! BS Sangnex AI मध्ये आपले स्वागत आहे. आपल्याला कोणते उत्पादन हवे आहे?',
    quantity: 'छान! आपल्याला किती प्रमाण हवे आहे? जसे की 100 नग किंवा 500 किलो.',
    city: 'डिलिव्हरी कोणत्या शहरात किंवा राज्यात हवी आहे?',
    name: 'आपले पूर्ण नाव काय आहे?',
    phone: 'कोटेशन पाठवण्यासाठी कृपया आपला WhatsApp किंवा मोबाईल नंबर सांगा.',
    done: 'धन्यवाद! आपली चौकशी नोंदवली गेली आहे. खालील बटणावर क्लिक करून WhatsApp वर पाठवा.',
    placeholder: 'येथे लिहा किंवा माइक दाबा...',
    tapMic: 'माइक दाबा आणि बोला',
    listening: 'ऐकत आहे... बोला',
    speaking: 'AI बोलत आहे...',
    send: 'पाठवा',
  },
  gu: {
    code: 'gu-IN',
    tx: 'gu',
    label: 'ગુજરાતી (Gujarati)',
    short: 'Gujarati',
    welcome: 'નમસ્તે! BS Sangnex AI માં આપનું સ્વાગત છે. તમને કઈ પ્રોડક્ટ જોઈએ છે?',
    quantity: 'ખૂબ સરસ! તમને કેટલી ક્વોન્ટિટી જોઈએ છે? જેમ કે 100 પીસ કે 500 કિલો.',
    city: 'ડિલિવરી કયા શહેર અથવા રાજ્યમાં જોઈએ છે?',
    name: 'તમારું શુભ નામ શું છે?',
    phone: 'ક્વોટેશન મોકલવા માટે તમારો WhatsApp અથવા મોબાઇલ નંબર જણાવો.',
    done: 'આભાર! તમારી ઇન્ક્વાયરી નોંધાઈ ગઈ છે. નીચેના બટન પર ક્લિક કરીને WhatsApp પર મોકલો.',
    placeholder: 'અહીં લખો અથવા માઇક દબાવો...',
    tapMic: 'માઇક દબાવો અને બોલો',
    listening: 'સાંભળી રહ્યો છું... બોલો',
    speaking: 'AI બોલી રહ્યું છે...',
    send: 'મોકલો',
  },
  bn: {
    code: 'bn-IN',
    tx: 'bn',
    label: 'বাংলা (Bengali)',
    short: 'Bengali',
    welcome: 'নমস্কার! BS Sangnex AI-তে স্বাগতম। আপনার কোন প্রোডাক্ট প্রয়োজন?',
    quantity: 'খুব ভালো! আপনার কত পরিমাণ লাগবে? যেমন 100 পিস বা 500 কেজি।',
    city: 'ডেলিভারি কোন শহর বা রাজ্যে লাগবে?',
    name: 'আপনার নাম কী?',
    phone: 'কোটেশন পাঠানোর জন্য অনুগ্রহ করে আপনার WhatsApp বা মোবাইল নম্বর দিন।',
    done: 'ধন্যবাদ! আপনার ইনকোয়ারি নোট করা হয়েছে। নিচের বাটনে ক্লিক করে WhatsApp-এ পাঠান।',
    placeholder: 'এখানে লিখুন বা মাইক চাপুন...',
    tapMic: 'মাইক চাপুন এবং বলুন',
    listening: 'শুনছি... বলুন',
    speaking: 'AI বলছে...',
    send: 'পাঠান',
  },
  pa: {
    code: 'pa-IN',
    tx: 'pa',
    label: 'ਪੰਜਾਬੀ (Punjabi)',
    short: 'Punjabi',
    welcome: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! BS Sangnex AI ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਤੁਹਾਨੂੰ ਕਿਹੜਾ ਪ੍ਰੋਡਕਟ ਚਾਹੀਦਾ ਹੈ?',
    quantity: 'ਬਹੁਤ ਵਧੀਆ! ਤੁਹਾਨੂੰ ਇਸਦੀ ਕਿੰਨੀ ਮਾਤਰਾ ਚਾਹੀਦੀ ਹੈ? ਜਿਵੇਂ 100 ਪੀਸ ਜਾਂ 500 ਕਿਲੋ।',
    city: 'ਡਿਲੀਵਰੀ ਕਿਸ ਸ਼ਹਿਰ ਜਾਂ ਰਾਜ ਵਿੱਚ ਚਾਹੀਦੀ ਹੈ?',
    name: 'ਤੁਹਾਡਾ ਨਾਮ ਕੀ ਹੈ?',
    phone: 'ਕੋਟੇਸ਼ਨ ਭੇਜਣ ਲਈ ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ WhatsApp ਜਾਂ ਮੋਬਾਈਲ ਨੰਬਰ ਦੱਸੋ।',
    done: 'ਧੰਨਵਾਦ! ਤੁਹਾਡੀ ਇਨਕੁਆਇਰੀ ਨੋਟ ਹੋ ਗਈ ਹੈ। ਹੇਠਾਂ ਬਟਨ ਦਬਾ ਕੇ WhatsApp ਤੇ ਭੇਜੋ।',
    placeholder: 'ਇੱਥੇ ਲਿਖੋ ਜਾਂ ਮਾਈਕ ਦਬਾਓ...',
    tapMic: 'ਮਾਈਕ ਦਬਾਓ ਅਤੇ ਬੋਲੋ',
    listening: 'ਸੁਣ ਰਿਹਾ ਹਾਂ... ਬੋਲੋ',
    speaking: 'AI ਬੋਲ ਰਿਹਾ ਹੈ...',
    send: 'ਭੇਜੋ',
  },
};

const STEPS = ['product', 'quantity', 'city', 'name', 'phone', 'done'];

async function translateText(text, sourceLangKey, targetLangKey) {
  const sl = LANGUAGES[sourceLangKey]?.tx || 'auto';
  const tl = LANGUAGES[targetLangKey]?.tx || 'en';
  if (!text.trim() || sl === tl) return text;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(
      text
    )}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.[0]?.map((item) => item?.[0] || '').join('');
      if (translated) return translated;
    }
  } catch (e) {}

  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${sl}|${tl}`;
    const res = await fetch(mmUrl);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText;
      if (translated) return translated;
    }
  } catch (e) {}

  return text;
}

export default function VoiceAssistantPage() {
  const [mode, setMode] = useState('translator'); // 'translator' | 'enquiry'

  // Common voice states
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const recognitionRef = useRef(null);

  // --- ENQUIRY MODE STATE ---
  const [lang, setLang] = useState('hi');
  const [started, setStarted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [autoMic, setAutoMic] = useState(true);
  const [lead, setLead] = useState({
    product: '',
    quantity: '',
    city: '',
    name: '',
    phone: '',
  });
  const autoMicRef = useRef(autoMic);
  const langRef = useRef(lang);
  const stepIndexRef = useRef(stepIndex);
  const chatEndRef = useRef(null);

  // --- 2-WAY TRANSLATOR STATE ---
  const [buyerLang, setBuyerLang] = useState('ta');
  const [supplierLang, setSupplierLang] = useState('hi');
  const [activeSpeaker, setActiveSpeaker] = useState(null); // 'buyer' | 'supplier' | null
  const [isTranslating, setIsTranslating] = useState(false);
  const [txInput, setTxInput] = useState('');
  const [txLogs, setTxLogs] = useState([]);
  const txEndRef = useRef(null);

  useEffect(() => {
    autoMicRef.current = autoMic;
  }, [autoMic]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  useEffect(() => {
    stepIndexRef.current = stepIndex;
  }, [stepIndex]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) setMicSupported(false);
    }
    return () => stopAllAudio();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    txEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [txLogs]);

  const stopAllAudio = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
    }
    setIsListening(false);
    setIsSpeaking(false);
    setActiveSpeaker(null);
  };

  const speakText = (text, langKey, onEndCallback = null) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      if (onEndCallback) onEndCallback();
      return;
    }

    window.speechSynthesis.cancel();
    const cfg = LANGUAGES[langKey] || LANGUAGES.hi;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = cfg.code;
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const match =
      voices.find((v) => v.lang.toLowerCase() === cfg.code.toLowerCase()) ||
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(cfg.code.slice(0, 2).toLowerCase())
      );
    if (match) utterance.voice = match;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      if (onEndCallback) onEndCallback();
    };
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // --- ENQUIRY FUNCTIONS ---
  const startEnquiryMic = (overrideLang) => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setMicSupported(false);
      return;
    }
    stopAllAudio();

    const activeLang = overrideLang || langRef.current;
    const cfg = LANGUAGES[activeLang] || LANGUAGES.hi;
    const recognition = new SR();
    recognition.lang = cfg.code;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) handleUserReply(transcript);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (e) {
      setIsListening(false);
    }
  };

  const startConversation = (selectedLang = lang) => {
    stopAllAudio();
    const cfg = LANGUAGES[selectedLang] || LANGUAGES.hi;
    setStarted(true);
    setStepIndex(0);
    setLead({ product: '', quantity: '', city: '', name: '', phone: '' });
    setMessages([{ role: 'ai', text: cfg.welcome }]);
    speakText(cfg.welcome, selectedLang, () => {
      if (autoMicRef.current && stepIndexRef.current < 5) {
        setTimeout(() => startEnquiryMic(langRef.current), 350);
      }
    });
  };

  const handleUserReply = (rawText) => {
    const text = rawText.trim();
    if (!text) return;

    const currentStep = stepIndexRef.current;
    const activeLang = langRef.current;
    const cfg = LANGUAGES[activeLang] || LANGUAGES.hi;
    if (currentStep >= 5) return;

    const field = STEPS[currentStep];
    setLead((prev) => ({ ...prev, [field]: text }));

    const nextIndex = currentStep + 1;
    stepIndexRef.current = nextIndex;
    setStepIndex(nextIndex);

    let aiReply = cfg.done;
    if (nextIndex === 1) aiReply = cfg.quantity;
    if (nextIndex === 2) aiReply = cfg.city;
    if (nextIndex === 3) aiReply = cfg.name;
    if (nextIndex === 4) aiReply = cfg.phone;

    setMessages((prev) => [
      ...prev,
      { role: 'user', text },
      { role: 'ai', text: aiReply },
    ]);
    setInputText('');

    speakText(aiReply, activeLang, () => {
      if (autoMicRef.current && nextIndex < 5) {
        setTimeout(() => startEnquiryMic(langRef.current), 350);
      }
    });
  };

  // --- 2-WAY TRANSLATOR FUNCTIONS ---
  const processTranslation = async (speaker, rawText) => {
    const text = rawText.trim();
    if (!text) return;

    const fromKey = speaker === 'buyer' ? buyerLang : supplierLang;
    const toKey = speaker === 'buyer' ? supplierLang : buyerLang;

    setIsTranslating(true);
    const translated = await translateText(text, fromKey, toKey);
    setIsTranslating(false);

    const entry = {
      id: Date.now(),
      speaker,
      fromKey,
      toKey,
      original: text,
      translated,
    };

    setTxLogs((prev) => [...prev, entry]);
    setTxInput('');
    speakText(translated, toKey);
  };

  const startTranslatorMic = (speaker) => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setMicSupported(false);
      return;
    }

    if (isListening && activeSpeaker === speaker) {
      stopAllAudio();
      return;
    }

    stopAllAudio();
    const fromKey = speaker === 'buyer' ? buyerLang : supplierLang;
    const cfg = LANGUAGES[fromKey] || LANGUAGES.hi;

    const recognition = new SR();
    recognition.lang = cfg.code;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setActiveSpeaker(speaker);
    };
    recognition.onend = () => {
      setIsListening(false);
      setActiveSpeaker(null);
    };
    recognition.onerror = () => {
      setIsListening(false);
      setActiveSpeaker(null);
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        processTranslation(speaker, transcript);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (e) {
      setIsListening(false);
      setActiveSpeaker(null);
    }
  };

  const swapLanguages = () => {
    stopAllAudio();
    const oldBuyer = buyerLang;
    setBuyerLang(supplierLang);
    setSupplierLang(oldBuyer);
  };

  const cfg = LANGUAGES[lang] || LANGUAGES.hi;
  const isDone = stepIndex >= 5;

  const enquiryWhatsappText = encodeURIComponent(
    `New Voice Enquiry (${cfg.label}):\n` +
      `Product: ${lead.product}\n` +
      `Quantity: ${lead.quantity}\n` +
      `City: ${lead.city}\n` +
      `Name: ${lead.name}\n` +
      `Phone: ${lead.phone}`
  );

  const txWhatsappText = encodeURIComponent(
    `BS Sangnex Translated Chat (${LANGUAGES[buyerLang].short} ↔ ${LANGUAGES[supplierLang].short}):\n\n` +
      txLogs
        .map(
          (l) =>
            `${l.speaker === 'buyer' ? 'Buyer' : 'Supplier'} (${LANGUAGES[l.fromKey].short}): ${l.original}\n→ ${LANGUAGES[l.toKey].short}: ${l.translated}`
        )
        .join('\n\n')
  );

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-3 flex flex-col items-center">
      <div className="w-full max-w-md space-y-3">
        {/* Header + Mode Switcher */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold text-slate-900">BS Sangnex Voice AI</h1>
              <p className="text-xs text-slate-500">11 Indian Languages • ₹0 Browser Voice</p>
            </div>
            {isSpeaking && (
              <button
                type="button"
                onClick={stopAllAudio}
                className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700"
              >
                Stop Voice
              </button>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setMode('translator');
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === 'translator'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              2-Way Translator
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setMode('enquiry');
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === 'enquiry'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Enquiry Assistant
            </button>
          </div>
        </div>

        {/* ================= 2-WAY LIVE TRANSLATOR MODE ================= */}
        {mode === 'translator' && (
          <>
            {/* Language Pair Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm space-y-2.5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                <div>
                  <label className="block text-[11px] font-semibold text-blue-700 mb-1">
                    Buyer Language
                  </label>
                  <select
                    value={buyerLang}
                    onChange={(e) => setBuyerLang(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-2 py-2 text-xs font-medium text-slate-800 focus:outline-none"
                  >
                    {Object.entries(LANGUAGES).map(([k, item]) => (
                      <option key={k} value={k}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={swapLanguages}
                  className="mb-0.5 h-9 w-9 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  title="Swap languages"
                >
                  ⇄
                </button>

                <div>
                  <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
                    Supplier Language
                  </label>
                  <select
                    value={supplierLang}
                    onChange={(e) => setSupplierLang(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-2 py-2 text-xs font-medium text-slate-800 focus:outline-none"
                  >
                    {Object.entries(LANGUAGES).map(([k, item]) => (
                      <option key={k} value={k}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dual Mic Controls (Top-aligned!) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!micSupported || isTranslating}
                  onClick={() => startTranslatorMic('buyer')}
                  className={`rounded-xl py-3 px-2 text-white font-semibold text-xs shadow-sm transition flex flex-col items-center gap-1 ${
                    isListening && activeSpeaker === 'buyer'
                      ? 'bg-red-500 animate-pulse'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  <span className="text-xl">
                    {isListening && activeSpeaker === 'buyer' ? '■' : '🎤'}
                  </span>
                  <span>
                    {isListening && activeSpeaker === 'buyer'
                      ? 'Listening...'
                      : `Buyer (${LANGUAGES[buyerLang].short})`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!micSupported || isTranslating}
                  onClick={() => startTranslatorMic('supplier')}
                  className={`rounded-xl py-3 px-2 text-white font-semibold text-xs shadow-sm transition flex flex-col items-center gap-1 ${
                    isListening && activeSpeaker === 'supplier'
                      ? 'bg-red-500 animate-pulse'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <span className="text-xl">
                    {isListening && activeSpeaker === 'supplier' ? '■' : '🎤'}
                  </span>
                  <span>
                    {isListening && activeSpeaker === 'supplier'
                      ? 'Listening...'
                      : `Supplier (${LANGUAGES[supplierLang].short})`}
                  </span>
                </button>
              </div>

              {/* Optional Text Input for Testing */}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={txInput}
                  onChange={(e) => setTxInput(e.target.value)}
                  placeholder="Ya type karke translate karein..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isTranslating || !txInput.trim()}
                  onClick={() => processTranslation('buyer', txInput)}
                  className="rounded-xl bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
                >
                  Buyer
                </button>
                <button
                  type="button"
                  disabled={isTranslating || !txInput.trim()}
                  onClick={() => processTranslation('supplier', txInput)}
                  className="rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
                >
                  Supplier
                </button>
              </div>

              {isTranslating && (
                <p className="text-center text-xs text-blue-600 font-medium">
                  Translating...
                </p>
              )}
              {!micSupported && (
                <p className="text-center text-xs text-amber-600">
                  Mic support ke liye Google Chrome mein open karein.
                </p>
              )}
            </div>

            {/* Translation Conversation Log */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm max-h-[45vh] overflow-y-auto space-y-2.5">
              {txLogs.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-4">
                  Upar <strong>Buyer</strong> ya <strong>Supplier</strong> mic dabayein aur bolein — turant doosri bhasha mein translate aur bolkar sunayega.
                </p>
              ) : (
                txLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`rounded-xl p-2.5 border text-xs space-y-1 ${
                      log.speaker === 'buyer'
                        ? 'bg-blue-50/70 border-blue-200'
                        : 'bg-emerald-50/70 border-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-bold text-[11px] ${
                          log.speaker === 'buyer' ? 'text-blue-800' : 'text-emerald-800'
                        }`}
                      >
                        {log.speaker === 'buyer' ? 'Buyer' : 'Supplier'} ({LANGUAGES[log.fromKey].short} → {LANGUAGES[log.toKey].short})
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(log.translated, log.toKey)}
                        className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        🔊 Suno
                      </button>
                    </div>
                    <p className="text-slate-500">{log.original}</p>
                    <p className="text-sm font-semibold text-slate-900">{log.translated}</p>
                  </div>
                ))
              )}
              <div ref={txEndRef} />
            </div>

            {txLogs.length > 0 && (
              <div className="flex gap-2">
                <a
                  href={`https://wa.me/?text=${txWhatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-xl bg-green-600 py-2.5 text-center text-xs font-semibold text-white hover:bg-green-700"
                >
                  Send Chat on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setTxLogs([])}
                  className="rounded-xl bg-white border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700"
                >
                  Clear
                </button>
              </div>
            )}
          </>
        )}

        {/* ================= ENQUIRY ASSISTANT MODE ================= */}
        {mode === 'enquiry' && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <select
                  value={lang}
                  onChange={(e) => {
                    const newLang = e.target.value;
                    setLang(newLang);
                    if (started) startConversation(newLang);
                  }}
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none"
                >
                  {Object.entries(LANGUAGES).map(([k, item]) => (
                    <option key={k} value={k}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1 text-xs text-slate-600 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={autoMic}
                    onChange={(e) => setAutoMic(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Auto-Mic
                </label>
              </div>

              {!started ? (
                <button
                  type="button"
                  onClick={() => startConversation(lang)}
                  className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Start Voice Enquiry ({cfg.short})
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={isDone || !micSupported}
                      onClick={() => (isListening ? stopAllAudio() : startEnquiryMic(lang))}
                      className={`h-14 w-14 rounded-full text-2xl text-white shadow-md transition ${
                        isListening
                          ? 'bg-red-500 animate-pulse'
                          : isDone
                          ? 'bg-slate-300'
                          : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      {isListening ? '■' : '🎤'}
                    </button>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-slate-800">
                        {isListening
                          ? cfg.listening
                          : isSpeaking
                          ? cfg.speaking
