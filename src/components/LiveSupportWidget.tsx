import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import type { ChatMessage, StoreSettings } from '../types';
import {
  loadLocalChatMessages,
  sendSupportMessage,
  subscribeChatMessages,
} from '../services/storeService';
import { isSafePhoneUrl } from '../utils/storeMath';

interface LiveSupportWidgetProps {
  settings: StoreSettings;
}

const CHAT_ID_KEY = 'abdullah_customer_chat_id_v1';

function getOrCreateChatId(): string {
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

export function LiveSupportWidget({ settings }: LiveSupportWidgetProps) {
  const [open, setOpen] = useState(false);
  const [chatId] = useState(() => getOrCreateChatId());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadLocalChatMessages(chatId));
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setMessages(loadLocalChatMessages(chatId));
    const unsub = subscribeChatMessages(chatId, (remote) => {
      setMessages(remote);
    });
    return () => unsub();
  }, [open, chatId]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, open]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft('');
    try {
      const { message } = await sendSupportMessage({
        chatId,
        customerName: customerName.trim() || 'সম্মানিত গ্রাহক',
        customerPhone: customerPhone.trim(),
        sender: 'customer',
        senderName: customerName.trim() || 'গ্রাহক',
        text,
      });
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-3 sm:bottom-20 sm:right-5 z-40 no-print">
      {open ? (
        <div className="animate-modal-pop w-[calc(100vw-2rem)] sm:w-[348px] h-[450px] bg-white border border-[#0a0a0a] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#0a0a0a] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                {settings.storeName} — লাইভ সাপোর্ট
              </div>
              <div className="text-[11px] text-white/75">সরাসরি চ্যাট অথবা ফোন কল করুন</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="লাইভ সাপোর্ট বন্ধ করুন"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Call Bar */}
          <a
            href={isSafePhoneUrl(settings.phone)}
            className="flex items-center justify-center gap-2 py-2.5 bg-[#fafafa] border-b border-[#e5e5e5] text-[#0a0a0a] text-xs font-semibold hover:bg-[#f4f4f5] transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>সরাসরি কল দিন:</span>
            <span className="font-mono">{settings.phone}</span>
          </a>

          {/* Optional Customer Info */}
          {messages.length === 0 && (
            <div className="p-3 bg-white border-b border-[#e5e5e5] grid grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="আপনার নাম"
                aria-label="আপনার নাম"
                className="px-2.5 py-1.5 text-xs border border-[#d4d4d8] rounded-lg focus:outline-none focus:border-[#0a0a0a]"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="মোবাইল নম্বর"
                aria-label="মোবাইল নম্বর"
                className="px-2.5 py-1.5 text-xs border border-[#d4d4d8] rounded-lg font-mono focus:outline-none focus:border-[#0a0a0a]"
              />
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-[#fafafa]">
            {messages.length === 0 ? (
              <div className="bg-white border border-[#e5e5e5] rounded-xl p-3 text-xs text-[#525252] leading-relaxed">
                আসসালামু আলাইকুম! পণ্য, দাম, অর্ডার বা ডেলিভারি সম্পর্কে কোনো প্রশ্ন থাকলে এখানে লিখুন অথবা উপরের নম্বরে কল দিন।
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`animate-page-enter flex ${m.sender === 'customer' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3 py-2 rounded-xl text-xs sm:text-sm leading-snug ${
                      m.sender === 'customer'
                        ? 'bg-[#0a0a0a] text-white'
                        : 'bg-white border border-[#e5e5e5] text-[#0a0a0a]'
                    }`}
                  >
                    {m.sender === 'admin' && (
                      <div className="text-[10px] font-bold text-[#525252] mb-0.5">
                        {settings.storeName}
                      </div>
                    )}
                    <div>{m.text}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-[#e5e5e5] flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="আপনার বার্তা লিখুন..."
              aria-label="লাইভ চ্যাট বার্তা"
              className="flex-1 px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg focus:outline-none focus:border-[#0a0a0a]"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="বার্তা পাঠান"
              className="px-3.5 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white rounded-lg disabled:opacity-40 transition-all active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="লাইভ সাপোর্ট ও ফোন কল"
          className="animate-support-float inline-flex items-center gap-2 p-3.5 sm:px-4 sm:py-3 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-semibold rounded-full shadow-2xl border border-white/15 transition-all active:scale-95"
        >
          <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">লাইভ সাপোর্ট</span>
        </button>
      )}
    </div>
  );
}
