import React, { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sparkles, X, Send } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNavigation } from './BottomNavigation';
import { getSiteSettings, DEFAULT_SITE_SETTINGS } from '../../services/api';
import { SiteSettings } from '../../types';

export const Layout: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [hideWa, setHideWa] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [botInput, setBotInput] = useState('');
  const [botMessages, setBotMessages] = useState<{ from: 'bot' | 'user'; text: string }[]>([
    { from: 'bot', text: 'আসসালামু আলাইকুম! Pixzen BD-তে স্বাগতম। ডাউনলোড, পেমেন্ট বা ডিজাইন সম্পর্কে যেকোনো প্রশ্ন করতে পারেন।' },
  ]);
  const [botBusy, setBotBusy] = useState(false);
  const footerRef = useRef<HTMLDivElement>(null);

  const handleBotSend = async (preset?: string) => {
    const q = (preset ?? botInput).trim();
    if (!q || botBusy) return;
    setBotInput('');
    setBotMessages((prev) => [...prev, { from: 'user', text: q }]);
    setBotBusy(true);

    const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || localStorage.getItem('pixzen_gemini_api_key') || '';
    if (apiKey) {
      try {
        const controller = new AbortController();
        const tid = window.setTimeout(() => controller.abort(), 6000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `You are Pixzen BD's friendly customer support bot. Answer concisely in Bangla (2-3 sentences max). Pixzen BD sells editable graphic design files (AI, EPS, PSD, PNG), software, and templates with instant Google Drive delivery. WhatsApp: ${settings.whatsapp || '01566088159'}.\nCustomer: ${q}`
                }]
              }],
              generationConfig: {
                maxOutputTokens: 160,
                temperature: 0.4,
              },
            }),
          }
        );
        window.clearTimeout(tid);
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          setBotMessages((prev) => [...prev, { from: 'bot', text: text.trim() }]);
          setBotBusy(false);
          return;
        }
      } catch {}
    }

    const lower = q.toLowerCase();
    let reply = `ধন্যবাদ! যেকোনো সহায়তার জন্য আমাদের WhatsApp (${settings.whatsapp || '01566088159'}) এ মেসেজ করতে পারেন।`;
    if (lower.includes('ডাউনলোড') || lower.includes('download')) {
      reply = 'ফ্রি প্রোডাক্টে সরাসরি ডাউনলোড বাটনে ক্লিক করলেই Google Drive লিংক পাবেন। পেইড প্রোডাক্ট অর্ডার কনফার্ম হলে আপনার Account > Downloads থেকে ডাউনলোড করতে পারবেন।';
    } else if (lower.includes('পেমেন্ট') || lower.includes('payment') || lower.includes('bkash') || lower.includes('nagad')) {
      reply = 'আপনি bKash বা Nagad-এর মাধ্যমে সহজেই পেমেন্ট করে অর্ডার কনফার্ম করতে পারবেন।';
    } else if (lower.includes('ফ্রি') || lower.includes('free')) {
      reply = 'হ্যাঁ! আমাদের শপে অনেক ফ্রি ডিজাইন ও সফটওয়্যার আছে—মেনু থেকে Shop বা Free Downloads-এ গিয়ে দেখতে পারেন।';
    }
    setBotMessages((prev) => [...prev, { from: 'bot', text: reply }]);
    setBotBusy(false);
  };

  useEffect(() => {
    getSiteSettings().then(setSettings);
  }, []);

  useEffect(() => {
    const checkOverlap = () => {
      if (!footerRef.current) return;
      const rect = footerRef.current.getBoundingClientRect();
      // Hide when the bottom bar of the footer (Design by Murad Rahman) enters the bottom of the viewport
      setHideWa(rect.bottom <= window.innerHeight + 60);
    };

    checkOverlap();
    window.addEventListener('scroll', checkOverlap, { passive: true });
    window.addEventListener('resize', checkOverlap);
    return () => {
      window.removeEventListener('scroll', checkOverlap);
      window.removeEventListener('resize', checkOverlap);
    };
  }, []);

  const waNumber = (settings.whatsapp || '01566088159').replace(/[^0-9]/g, '');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <div ref={footerRef}>
        <Footer />
      </div>
      <BottomNavigation />

      {/* AI Customer Support Bot */}
      {botOpen && (
        <div className="fixed bottom-48 md:bottom-36 right-4 md:right-6 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-purple-200 shadow-xl overflow-hidden flex flex-col">
          <div className="bg-[#7a00ea] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-bold">Pixzen BD AI Support</span>
            </div>
            <button type="button" onClick={() => setBotOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto bg-slate-50 text-xs">
            {botMessages.map((m, i) => (
              <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`px-3 py-2 rounded-xl max-w-[85%] leading-relaxed ${m.from === 'user' ? 'bg-[#7a00ea] text-white' : 'bg-white border border-slate-200 text-slate-800'}`}>
                  {m.text}
                </div>
              </div>
            ))}
            {botBusy && <div className="text-[11px] text-slate-400">লিখছে...</div>}
          </div>
          <div className="px-3 py-1.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar">
            {['ডাউনলোড কীভাবে?', 'পেমেন্ট?', 'ফ্রি ডিজাইন?'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleBotSend(q)}
                className="shrink-0 px-2 py-1 rounded-lg bg-purple-50 text-[#7a00ea] text-[10px] font-bold cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="p-2.5 bg-white border-t border-slate-100 flex gap-1.5">
            <input
              type="text"
              value={botInput}
              onChange={(e) => setBotInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleBotSend()}
              placeholder="প্রশ্ন লিখুন..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#7a00ea]"
            />
            <button
              type="button"
              onClick={() => handleBotSend()}
              className="px-3 py-1.5 rounded-xl bg-[#7a00ea] text-white cursor-pointer"
              aria-label="Send"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setBotOpen((o) => !o)}
        aria-label="AI Support Bot"
        className="fixed bottom-32 md:bottom-20 right-4 md:right-6 z-40 px-2.5 py-1.5 rounded-lg bg-[#7a00ea] hover:bg-purple-700 text-white text-[11px] font-bold shadow-md shadow-purple-500/25 flex items-center gap-1 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
      >
        <Sparkles className="w-3 h-3" />
        <span>AI Help</span>
      </button>

      {/* Floating WhatsApp Support Button */}
      <a
        href={`https://wa.me/88${waNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title={`Chat on WhatsApp (${settings.whatsapp || '01566088159'})`}
        className={`fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 animate-wa-zoom transition-all duration-300 hover:scale-110 active:scale-95 ${
          hideWa ? 'opacity-100 scale-100 md:opacity-0 md:pointer-events-none md:scale-75' : 'opacity-100 scale-100'
        }`}
      >
        <img src="/whatsapp.webp" alt="WhatsApp" className="w-11 h-11 md:w-12 md:h-12 object-contain drop-shadow-md" />
      </a>
    </div>
  );
};
