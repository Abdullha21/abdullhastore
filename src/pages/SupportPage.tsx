import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock, MapPin, Phone, Send } from 'lucide-react';
import type { AppRoute, ChatMessage, StoreSettings } from '../types';
import {
  loadLocalChatMessages,
  sendSupportMessage,
  subscribeChatMessages,
} from '../services/storeService';
import { isSafePhoneUrl } from '../utils/storeMath';

interface SupportPageProps {
  settings: StoreSettings;
  onNavigate: (route: AppRoute) => void;
}

const CHAT_ID_KEY = 'abdullah_customer_chat_id_v1';

function getChatId(): string {
  try {
    const existing = localStorage.getItem(CHAT_ID_KEY);
    if (existing) return existing;
    const fresh = `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    localStorage.setItem(CHAT_ID_KEY, fresh);
    return fresh;
  } catch {
    return `chat-${Date.now().toString(36)}`;
  }
}

export function SupportPage({ settings, onNavigate }: SupportPageProps) {
  const [chatId] = useState(() => getChatId());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadLocalChatMessages(chatId));
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(loadLocalChatMessages(chatId));
    return subscribeChatMessages(chatId, (remote) => setMessages(remote));
  }, [chatId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    const { message } = await sendSupportMessage({
      chatId,
      customerName: customerName || 'গ্রাহক',
      customerPhone,
      sender: 'customer',
      senderName: customerName || 'গ্রাহক',
      text,
    });
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
  };

  return (
    <div className="animate-page-enter space-y-6 pb-10">
      <div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#525252] hover:text-[var(--brand-primary)] mb-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> হোমপেজে ফিরুন
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0a0a0a]">লাইভ সাপোর্ট ও যোগাযোগ</h1>
        <p className="text-sm text-[#525252]">
          যেকোনো অর্ডার, পণ্য বা ডেলিভারি সহায়তার জন্য সরাসরি চ্যাট করুন অথবা কল দিন।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-3">
            <h2 className="font-bold text-base text-[#0a0a0a]">সরাসরি ফোন কল</h2>
            <p className="text-xs text-[#525252]">জরুরি অর্ডার বা ডেলিভারির খোঁজ নিতে কল দিন:</p>
            <a
              href={isSafePhoneUrl(settings.phone)}
              className="flex items-center justify-center gap-2 py-3 text-white font-mono font-bold text-base rounded-lg transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Phone className="w-4 h-4" />
              {settings.phone}
            </a>
          </div>

          <div className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-2.5 text-sm text-[#404040]">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--brand-primary)' }} />
              <span>{settings.address}</span>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--brand-primary)' }} />
              <span>{settings.openingHours}</span>
            </div>
          </div>
        </div>

        <section className="lg:col-span-2 bg-white border border-[#e5e5e5] rounded-xl flex flex-col h-[480px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e5e5e5] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base text-[#0a0a0a]">লাইভ চ্যাট</h2>
            {messages.length === 0 && (
              <div className="flex gap-2">
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার নাম"
                  className="px-2.5 py-1 text-xs border border-[#d4d4d8] rounded-lg w-28"
                />
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="মোবাইল"
                  className="px-2.5 py-1 text-xs border border-[#d4d4d8] rounded-lg font-mono w-28"
                />
              </div>
            )}
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#fafafa]">
            {messages.length === 0 ? (
              <div className="bg-white border border-[#e5e5e5] rounded-lg p-4 text-sm text-[#404040]">
                আসসালামু আলাইকুম! আপনার প্রশ্নটি নিচে লিখুন, আমাদের দোকান থেকে দ্রুত উত্তর দেওয়া হবে।
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`animate-page-enter flex ${m.sender === 'customer' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-xl text-sm ${
                      m.sender === 'customer'
                        ? 'text-white'
                        : 'bg-white border border-[#e5e5e5] text-[#0a0a0a]'
                    }`}
                    style={m.sender === 'customer' ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                  >
                    {m.text}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-[#e5e5e5] flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="আপনার বার্তা লিখুন..."
              className="flex-1 px-3.5 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
            <button
              type="submit"
              className="px-4 py-2 text-white rounded-lg inline-flex items-center gap-1.5 text-sm font-semibold"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Send className="w-4 h-4" /> পাঠান
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
