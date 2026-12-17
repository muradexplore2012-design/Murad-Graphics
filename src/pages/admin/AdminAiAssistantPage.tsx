import React, { useEffect, useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { getAllProductsAdmin, getAllOrdersAdmin, getCategories } from '../../services/api';
import { Product, Order, Category } from '../../types';

export const AdminAiAssistantPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{ from: 'ai' | 'user'; text: string }[]>([
    {
      from: 'ai',
      text: 'আসসালামু আলাইকুম! আমি PixzenBD-এর পার্সোনাল AI অ্যাসিস্ট্যান্ট। সেল, অর্ডার, ফ্রি ডাউনলোড বা প্রোডাক্ট সম্পর্কে যেকোনো প্রশ্ন করুন।',
    },
  ]);

  useEffect(() => {
    Promise.all([getAllProductsAdmin(), getAllOrdersAdmin(), getCategories()])
      .then(([p, o, c]) => {
        setProducts(p);
        setOrders(o);
        setCategories(c);
      })
      .catch(() => {});
  }, []);

  const handleSend = async (preset?: string) => {
    const q = (preset ?? input).trim();
    if (!q || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { from: 'user', text: q }]);
    setBusy(true);

    const totalRev = orders
      .filter((o) => o.status === 'verified')
      .reduce((s, o) => s + (Number(o.total) || 0), 0);
    const pendingCount = orders.filter((o) => o.status === 'pending').length;
    const freeCount = products.filter((p) => p.isFree).length;
    const paidCount = products.filter((p) => !p.isFree).length;
    const freeOrders = orders.filter((o) => (Number(o.total) || 0) === 0).length;
    const totalDownloads = products.reduce((s, p) => s + (Number(p.downloadCount) || 0), 0);

    const apiKey =
      (import.meta as any).env?.VITE_GEMINI_API_KEY ||
      localStorage.getItem('pixzen_gemini_api_key') ||
      '';

    if (apiKey) {
      try {
        const controller = new AbortController();
        const tid = window.setTimeout(() => controller.abort(), 5000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are PixzenBD's Personal Admin AI Assistant. Answer concisely in Bangla using these live stats:
- Total Products: ${products.length} (Free: ${freeCount}, Paid: ${paidCount})
- Total Orders: ${orders.length} (Pending: ${pendingCount}, Free Downloads/Orders: ${freeOrders}, Total Download Count: ${totalDownloads})
- Verified Revenue: ৳${totalRev}
- Categories: ${categories.length}
Question: ${q}`,
                    },
                  ],
                },
              ],
              generationConfig: { maxOutputTokens: 200, temperature: 0.4 },
            }),
          }
        );
        window.clearTimeout(tid);
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          setMessages((prev) => [...prev, { from: 'ai', text: text.trim() }]);
          setBusy(false);
          return;
        }
      } catch {}
    }

    const lower = q.toLowerCase();
    let reply = `PixzenBD লাইভ রিপোর্ট: মোট প্রোডাক্ট ${products.length}টি (ফ্রি ${freeCount}টি, পেইড ${paidCount}টি), মোট অর্ডার ${orders.length}টি (পেন্ডিং ${pendingCount}টি), এবং মোট আয় ৳${totalRev}।`;
    if (lower.includes('download') || lower.includes('ডাউনলোড') || lower.includes('koyjon') || lower.includes('কয়জন')) {
      reply = `এখন পর্যন্ত PixzenBD-তে ফ্রি প্রোডাক্ট ডাউনলোড/অর্ডার হয়েছে ${freeOrders}টি (মোট ডাউনলোড কাউন্ট ${totalDownloads}টি)।`;
    } else if (lower.includes('সেল') || lower.includes('আয়') || lower.includes('revenue') || lower.includes('sale')) {
      reply = `PixzenBD-তে এখন পর্যন্ত ভেরিফায়েড মোট আয় ৳${totalRev} (মোট অর্ডার ${orders.length}টি)।`;
    } else if (lower.includes('পেন্ডিং') || lower.includes('pending')) {
      reply = `বর্তমানে ${pendingCount}টি অর্ডার পেন্ডিং অবস্থায় আছে।`;
    } else if (lower.includes('ফ্রি') || lower.includes('free')) {
      reply = `PixzenBD-তে মোট ${freeCount}টি ফ্রি এবং ${paidCount}টি পেইড প্রোডাক্ট রয়েছে।`;
    }

    setMessages((prev) => [...prev, { from: 'ai', text: reply }]);
    setBusy(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-purple-50 border border-purple-200 text-[#7a00ea] flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">PixzenBD AI Assistant</h1>
          <p className="text-xs text-slate-500">আপনার ওয়েবসাইটের সেল, অর্ডার ও প্রোডাক্টের লাইভ তথ্য জানতে প্রশ্ন করুন।</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
        <div className="p-5 space-y-3 min-h-[320px] max-h-[460px] overflow-y-auto bg-slate-50/70">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm max-w-[85%] leading-relaxed ${
                  m.from === 'user'
                    ? 'bg-[#7a00ea] text-white'
                    : 'bg-white border border-slate-200 text-slate-800 shadow-2xs'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {busy && <div className="text-xs text-slate-400">ভাবছে...</div>}
        </div>

        <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex flex-wrap gap-2">
          {['মোট সেল কত?', 'Free Product Koyjon Download korse?', 'পেন্ডিং অর্ডার?', 'ফ্রি প্রোডাক্ট কয়টি?'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7a00ea] text-xs font-bold transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="PixzenBD সম্পর্কে যেকোনো প্রশ্ন লিখুন..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7a00ea] focus:bg-white"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSend()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#7a00ea] hover:bg-purple-700 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>পাঠান</span>
          </button>
        </div>
      </div>
    </div>
  );
};
