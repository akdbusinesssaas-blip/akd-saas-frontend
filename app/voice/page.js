'use client';

import { useEffect, useRef, useState } from 'react';

const STEPS = [
  {
    key: 'product',
    hi: 'Namaste! BS Sangnex AI Assistant mein aapka swagat hai. Kripya batayein aapko kaunsa product chahiye?',
    en: 'Hello! Welcome to BS Sangnex AI Assistant. Which product are you looking for today?',
    placeholder: 'e.g., Exterior Paint 20L / Steel Pipe',
  },
  {
    key: 'quantity',
    hi: 'Bahut badhiya! Aapko iski kitni quantity chahiye? jaise 100 pieces ya 500 kg.',
    en: 'Got it! What quantity do you require? for example, 100 pieces or 500 kg.',
    placeholder: 'e.g., 200 pcs / 50 buckets',
  },
  {
    key: 'city',
    hi: 'Delivery kis city ya state mein chahiye?',
    en: 'Which city or state should this be delivered to?',
    placeholder: 'e.g., Mumbai / Pune / Jaipur',
  },
  {
    key: 'name',
    hi: 'Dhanyavaad! Quotation ke liye aapka naam ya company naam kya hai?',
    en: 'Thank you! May I know your name or company name for the quotation?',
    placeholder: 'e.g., Rajesh Traders',
  },
  {
    key: 'phone',
    hi: 'Last sawaal — apna WhatsApp mobile number bata dijiye taaki hum quotation bhej sakein.',
    en: 'One last question — please share your WhatsApp mobile number so we can send your quotation.',
    placeholder: 'e.g., 9876543210',
  },
];

export default function VoiceAIPage() {
  const [lang, setLang] = useState('hi-IN');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [autoMic, setAutoMic] = useState(true);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [lead, setLead] = useState({ product: '', quantity: '', city: '', name: '', phone: '' });
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('Call start karne ke liye "Start Voice AI Call" dabao');
  const [isListening, setIsListening] = useState(false);
  const [copied, setCopied] = useState(false);

  const recRef = useRef(null);
  const chatEndRef = useRef(null);
  const stepIndexRef = useRef(0);
  const leadRef = useRef({ product: '', quantity: '', city: '', name: '', phone: '' });
  const completedRef = useRef(false);
  const langRef = useRef('hi-IN');
  const autoMicRef = useRef(true);
  const voiceEnabledRef = useRef(true);

  useEffect(() => { stepIndexRef.current = stepIndex; }, [stepIndex]);
  useEffect(() => { leadRef.current = lead; }, [lead]);
  useEffect(() => { completedRef.current = completed; }, [completed]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { autoMicRef.current = autoMic; }, [autoMic]);
  useEffect(() => { voiceEnabledRef.current = voiceEnabled; }, [voiceEnabled]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const loadVoices = () => window.speechSynthesis?.getVoices();
    loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      try { window.speechSynthesis?.cancel(); } catch (_) {}
      try { recRef.current?.stop(); } catch (_) {}
    };
  }, []);

  const pickVoice = (targetLang) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const lower = targetLang.toLowerCase();
    return (
      voices.find((v) => v.lang.toLowerCase() === lower) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(lower.split('-')[0])) ||
      voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices[0] ||
      null
    );
  };

  const startListening = () => {
    if (completedRef.current || typeof window === 'undefined') return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setStatus('Real Google Chrome open karein (ya neeche type karein)');
      return;
    }
    try { recRef.current?.stop(); } catch (_) {}

    const rec = new SpeechRec();
    rec.lang = langRef.current;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => {
      setIsListening(true);
      setStatus('🎤 Mic ON — boliye, sun raha hoon...');
    };
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) handleAnswer(transcript);
    };
    rec.onerror = (e) => {
      setIsListening(false);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setStatus('Chrome mein mic permission Allow karein');
      } else if (e.error === 'no-speech') {
        setStatus('Kuch sunai nahi diya — mic dabao aur bolo');
      } else {
        setStatus(`Mic pause (${e.error}) — mic dabao ya type karein`);
      }
    };
    rec.onend = () => {
      setIsListening(false);
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch (_) {}
  };

  const speak = (text, autoListenAfter = true) => {
    if (!voiceEnabledRef.current || typeof window === 'undefined' || !window.speechSynthesis) {
      if (autoListenAfter && autoMicRef.current && !completedRef.current) {
        setTimeout(startListening, 300);
      }
      return;
    }
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const utter = new SpeechSynthesisUtterance(text);
      const chosen = pickVoice(langRef.current);
      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      } else {
        utter.lang = langRef.current;
      }
      utter.rate = 0.98;
      utter.volume = 1;
      utter.onstart = () => {
        try { recRef.current?.stop(); } catch (_) {}
        setIsListening(false);
        setStatus('🔊 AI bol raha hai...');
      };
      utter.onend = () => {
        if (autoListenAfter && autoMicRef.current && !completedRef.current) {
          setTimeout(startListening, 250);
        } else if (!completedRef.current) {
          setStatus('Mic button dabao aur jawab do');
        }
      };
      utter.onerror = () => {
        if (autoListenAfter && autoMicRef.current && !completedRef.current) {
          setTimeout(startListening, 300);
        } else {
          setStatus('Speaker error — Chrome & media volume check karein');
        }
      };
      window.speechSynthesis.speak(utter);
    } catch (_) {
      if (autoListenAfter && autoMicRef.current && !completedRef.current) {
        setTimeout(startListening, 300);
      }
    }
  };

  const askStep = (idx, activeLang = langRef.current) => {
    const step = STEPS[idx];
    const msg = activeLang === 'en-IN' ? step.en : step.hi;
    setMessages((prev) => [...prev, { sender: 'ai', text: msg }]);
    speak(msg, true);
  };

  const startCall = () => {
    setStarted(true);
    setCompleted(false);
    completedRef.current = false;
    setStepIndex(0);
    stepIndexRef.current = 0;
    const empty = { product: '', quantity: '', city: '', name: '', phone: '' };
    setLead(empty);
    leadRef.current = empty;
    setMessages([]);
    askStep(0, langRef.current);
  };

  const handleAnswer = (rawText) => {
    const text = rawText.trim();
    if (!text || completedRef.current) return;
    if (!started) setStarted(true);
    try { recRef.current?.stop(); } catch (_) {}

    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setInput('');

    const idx = stepIndexRef.current;
    const current = STEPS[idx];
    const updatedLead = { ...leadRef.current, [current.key]: text };
    setLead(updatedLead);
    leadRef.current = updatedLead;

    const next = idx + 1;
    if (next < STEPS.length) {
      setStepIndex(next);
      stepIndexRef.current = next;
      setTimeout(() => askStep(next, langRef.current), 250);
    } else {
      setCompleted(true);
      completedRef.current = true;
      const doneMsg =
        langRef.current === 'en-IN'
          ? `Thank you ${updatedLead.name}! Your enquiry for ${updatedLead.quantity} of ${updatedLead.product} (${updatedLead.city}) is ready. We will share your GST quotation on WhatsApp shortly.`
          : `Dhanyavaad ${updatedLead.name}! Aapki ${updatedLead.product} (${updatedLead.quantity}, ${updatedLead.city}) ki enquiry capture ho gayi hai. Hum jaldi hi aapko WhatsApp par GST quotation bhejenge.`;
      setMessages((prev) => [...prev, { sender: 'ai', text: doneMsg }]);
      speak(doneMsg, false);
      setStatus('Enquiry complete! Neeche se WhatsApp par bhej sakte ho.');
    }
  };

  const toggleMic = () => {
    if (!started || completed) {
      startCall();
      return;
    }
    if (isListening && recRef.current) {
      recRef.current.stop();
      setIsListening(false);
      setStatus('Mic paused — dubara dabao bolne ke liye');
      return;
    }
    startListening();
  };

  const summaryText = `New Voice AI Enquiry (BS Sangnex):\nProduct: ${lead.product}\nQuantity: ${lead.quantity}\nCity: ${lead.city}\nBuyer: ${lead.name}\nPhone: ${lead.phone}`;
  const digits = (lead.phone || '').replace(/\D/g, '');
  const waNum = digits.length === 10 ? `91${digits}` : digits;
  const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent(summaryText)}`;

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-3 text-slate-900 sm:px-4 sm:py-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-3">
        <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div>
            <h1 className="text-base font-extrabold text-blue-600 sm:text-lg">BS Sangnex Voice AI</h1>
            <p className="text-[11px] font-medium text-slate-500">Hands-Free Auto-Mic · ₹0 Call Cost</p>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="hi-IN">Hinglish / HI</option>
              <option value="en-IN">English (IN)</option>
            </select>
            <button
              onClick={() => setAutoMic(!autoMic)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                autoMic
                  ? 'border-green-200 bg-green-50 text-green-700'
                  : 'border-slate-300 bg-white text-slate-600'
              }`}
            >
              Auto-Mic: {autoMic ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => speak('Namaste! BS Sangnex Voice AI speaker test bilkul sahi chal raha hai.', false)}
              className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1.5 text-xs font-semibold text-blue-700"
            >
              Test
            </button>
            <button
              onClick={() => {
                if (voiceEnabled) window.speechSynthesis?.cancel();
                setVoiceEnabled(!voiceEnabled);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700"
            >
              {voiceEnabled ? '🔊' : '🔇'}
            </button>
          </div>
        </header>

        {/* Mic Controls Right Near The Top */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {!started ? (
            <div className="text-center">
              <p className="text-sm font-bold text-blue-900">1 Tap Mein Hands-Free Voice Call Shuru Hogi</p>
              <p className="mt-1 text-xs text-slate-600">
                AI ke bolne ke baad mic apne aap ON ho jayega — baar-baar button dabane ki zaroorat nahi!
              </p>
              <button
                onClick={startCall}
                className="mt-3 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-700"
              >
                ▶️ Start Voice AI Call
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <button
                onClick={toggleMic}
                className={`flex h-16 w-16 items-center justify-center rounded-full text-2xl text-white shadow-lg transition active:scale-95 ${
                  isListening ? 'bg-red-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                🎤
              </button>
              <p className="mt-2 text-center text-xs font-semibold text-slate-600">{status}</p>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAnswer(input);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={STEPS[Math.min(stepIndex, STEPS.length - 1)].placeholder}
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Send
            </button>
          </form>
        </section>

        {/* Compact Chat Transcript */}
        {messages.length > 0 && (
          <main className="max-h-[38vh] space-y-2.5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
            {messages.map((m, i) => (
              <div key={i} className={m.sender === 'ai' ? 'flex justify-start' : 'flex justify-end'}>
                <div
                  className={
                    m.sender === 'ai'
                      ? 'max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2 text-sm text-slate-800'
                      : 'max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 px-3.5 py-2 text-sm text-white'
                  }
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </main>
        )}

        {completed && (
          <section className="rounded-2xl border border-green-200 bg-green-50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-green-800">✅ Enquiry Captured</h2>
              <button
                onClick={startCall}
                className="rounded-lg border border-green-300 bg-white px-2.5 py-1 text-xs font-semibold text-green-700"
              >
                New Call
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-green-100 bg-white p-2">
                <span className="text-slate-400">Product</span>
                <p className="font-bold">{lead.product}</p>
              </div>
              <div className="rounded-lg border border-green-100 bg-white p-2">
                <span className="text-slate-400">Quantity</span>
                <p className="font-bold">{lead.quantity}</p>
              </div>
              <div className="rounded-lg border border-green-100 bg-white p-2">
                <span className="text-slate-400">City</span>
                <p className="font-bold">{lead.city}</p>
              </div>
              <div className="rounded-lg border border-green-100 bg-white p-2">
                <span className="text-slate-400">Buyer / Phone</span>
                <p className="font-bold">{lead.name}</p>
                <p>{lead.phone}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-xl bg-green-600 py-2.5 text-center text-xs font-bold text-white hover:bg-green-700"
              >
                Send Summary on WhatsApp
              </a>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(summaryText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700"
              >
                {copied ? 'Copied ✓' : 'Copy Summary'}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
