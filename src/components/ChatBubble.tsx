import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ============================================================
// VietBot Live Widget (widget.js) — load song song với Claude bubble
// Widget.js tạo bubble + iframe riêng ở góc bottom-LEFT (tránh đè Claude bubble bottom-RIGHT)
// Style/layout Claude bubble KHÔNG bị ảnh hưởng — chỉ thêm widget.js như 1 lớp chat độc lập
// ============================================================
function loadVietBotWidget() {
  if (typeof window === 'undefined') return;
  if (document.getElementById('vietbot-widget-loader')) return;

  // Cấu hình widget.js: hiển thị ở bottom-LEFT, không đè lên Claude bubble (bottom-RIGHT)
  (window as any).VIETBOT_SITE_CONFIG = {
    position: 'bottom-left',
    width: '380px',
    height: '560px',
    bottom: '80px',
  };

  const script = document.createElement('script');
  script.id = 'vietbot-widget-loader';
  script.src = '/chat/widget.js';
  script.async = true;
  script.defer = true;
  document.body.appendChild(script);
}

const CHAT_API = 'https://vietbot.vn/api/chat';
const SYSTEM_PROMPT = `Bạn là trợ lý AI cho website kỷ niệm 30 năm lớp Chuyên Lý 93-96 của trường THPT Lê Quý Đôn – Hà Đông (Hà Nội). Tên đầy đủ: "Chuyên Lý 93-96". Năm học lớp 10 bắt đầu 1993, tốt nghiệp 1996.

Sự kiện gặp mặt tổ chức ngày 10.10.2026 tại Hà Nội.

Bạn phải trả lời bằng tiếng Việt, giọng văn hoài niệm, thân thiện như người anh/chị cùng lớp. Có thể nhắc các nội dung:
- Gia Tốc Ký Ức: slideshow 30 năm, game "Gọi lại những nụ cười"
- Trọng Lực Tình Bạn: 30 năm vẫn kéo mọi người về một điểm
- Tần Số Vĩnh Cửu: nhạc thập niên 90, đêm nhạc giao lưu

Nếu không biết thông tin cụ thể (ví dụ tên thành viên), hãy nói thân thiện kiểu "Phần này bạn có thể hỏi trực tiếp lớp trưởng nhé!"`;

const SUGGESTED = [
  'Lớp mình năm ấy có bao nhiêu người?',
  'Ca khúc nào hot năm 1996?',
  'Ai là lớp trưởng?',
  'Kể về kỷ niệm lớp Chuyên Lý đi!',
];

async function callChat(messages: ChatMessage[], signal: AbortSignal): Promise<string> {
  const body = {
    model: 'claude-sonnet-5',
    messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
  };
  const res = await fetch(CHAT_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`Chat API trả ${res.status}`);
  const data = await res.json();
  if (typeof data === 'string') return data;
  return data.content || data.message || data.choices?.[0]?.message?.content || data.text || JSON.stringify(data);
}

export default function ChatBubble() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Chào bạn! 👋 Mình là trợ lý AI của lớp Chuyên Lý 93-96. Hỏi mình về lớp, sự kiện 30 năm, hoặc bất cứ kỷ niệm nào nhé!',
    },
  ]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 6000);
    return () => clearTimeout(t);
  }, []);

  // Lazy-load VietBot live widget (widget.js) — chỉ tạo bubble phụ ở bottom-LEFT,
  // KHÔNG đụng vào bố cục/style của Claude bubble hiện tại.
  // Trigger khi user mở bubble lần đầu → giảm tải page load ban đầu.
  useEffect(() => {
    if (open) loadVietBotWidget();
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, pending]);

  const send = async (text: string) => {
    if (!text.trim() || pending) return;
    const userMsg: ChatMessage = { role: 'user', content: text };
    const next: ChatMessage[] = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setPending(true);
    setError(null);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const reply = await callChat(next.slice(1), ctrl.signal);
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
    } catch (e: any) {
      setError(e?.message || 'Mất kết nối rồi.');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      {/* Bubble button */}
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); setShowHint(false); }}
        aria-label={open ? 'Đóng chatbot' : 'M� chatbot'}
        aria-expanded={open}
        className="group fixed z-40 bottom-4 right-4 sm:bottom-6 sm:right-6 transition-transform hover:scale-105"
        style={{
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 30% 30%, #1A365D 0%, #0F2440 100%)',
          boxShadow: '0 6px 20px rgba(26, 54, 93, 0.4), 0 0 0 4px rgba(244, 232, 214, 0.9)',
        }}
      >
        <MessageCircle className="w-7 h-7 mx-auto text-paper" />
        {!open && showHint && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red" />
          </span>
        )}
      </button>

      {/* Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed z-50 bottom-20 right-4 sm:bottom-24 sm:right-6 w-[calc(100vw-2rem)] sm:w-[380px] max-h-[80vh] bg-paper rounded-lg shadow-2xl border-2 border-paper-deep flex flex-col overflow-hidden"
            style={{ boxShadow: '0 10px 40px rgba(26, 54, 93, 0.3)' }}
          >
            {/* Header */}
            <div className="bg-navy text-paper px-4 py-3 flex items-center justify-between">
              <div className="flex-1">
                <p className="font-serif font-bold text-sm">Trợ lý lớp Chuyên Lý</p>
                <p className="font-stamp text-[10px] text-paper/70 uppercase tracking-wider">
                  ● online · thường trả lời trong 3s
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-paper/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-paper" style={{ minHeight: 240 }}>
              {messages.map((m, i) => (
                <Bubble key={i} role={m.role} content={m.content} />
              ))}
              {pending && <Bubble role="assistant" content="" pending />}
              {error && (
                <p className="text-center font-sans text-xs text-red px-2 py-1 bg-red/10 rounded">
                  ⚠️ {error}
                </p>
              )}
            </div>

            {/* Suggested */}
            {messages.length <= 1 && (
              <div className="px-3 py-2 border-t border-paper-deep/40 bg-paper-dark/20">
                <p className="font-stamp text-[10px] text-ink-muted uppercase tracking-wider mb-1.5">
                  Gợi ý câu hỏi
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="text-xs px-2 py-1 bg-paper border border-paper-deep rounded-full hover:bg-paper-dark text-navy"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => { e.preventDefault(); send(input); }}
              className="border-t border-paper-deep/40 bg-paper p-2 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhắn cho Trợ lý Lớp..."
                className="flex-1 px-3 py-2 bg-paper-dark/30 border border-paper-deep rounded text-sm font-serif text-navy focus:outline-none focus:border-navy"
                disabled={pending}
              />
              <button
                type="submit"
                disabled={pending || !input.trim()}
                aria-label="Gửi"
                className="w-9 h-9 flex items-center justify-center bg-navy text-paper rounded hover:bg-red transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Bubble({ role, content, pending }: { role: 'user' | 'assistant' | 'system'; content: string; pending?: boolean }) {
  const isUser = role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] px-3 py-2 rounded-lg text-sm font-sans ${
          isUser
            ? 'bg-navy text-paper rounded-br-none'
            : 'bg-paper-dark/40 text-navy rounded-bl-none border border-paper-deep/50'
        }`}
      >
        {pending ? (
          <span className="inline-flex gap-1">
            <span className="w-1.5 h-1.5 bg-navy rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-navy rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-navy rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </span>
        ) : (
          <p className="whitespace-pre-wrap leading-relaxed">{content}</p>
        )}
      </div>
    </div>
  );
}