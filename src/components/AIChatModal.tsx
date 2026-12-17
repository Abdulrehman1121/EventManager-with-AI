'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, MessageSquare, X, Send, Bot, User, Loader2 } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const PRESET_QUESTIONS = [
  'Biryani catering cost for 200 guests in Karachi?',
  'How many deghs needed for 150 people?',
  'Barat event sequence & hall timeline?',
  'Save on marquee rent & bridal dress?',
];

export default function AIChatModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Assalam-o-Alaikum! I am your Mehfilo Event Advisor. Ask me anything about Pakistani weddings, degh counts, venue rates, budget planning, or emergency arrangements.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newHistory }),
      });
      const data = await res.json();
      if (data.reply) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I had a brief connection issue. Please feel free to ask again or message our vendor support directly.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2 bg-[#065F46] hover:bg-[#044E39] text-white p-3 sm:px-4 sm:py-2.5 rounded-full shadow-lg transition active:scale-95 border border-white/20"
          aria-label="Open Mehfilo AI Advisor"
        >
          <Sparkles className="w-4 h-4 text-amber-300 group-hover:rotate-12 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline">
            Ask Mehfilo AI
          </span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="w-[calc(100vw-2rem)] max-w-[380px] h-[500px] bg-white rounded-2xl shadow-2xl border border-[#E5E2D9] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="bg-[#065F46] text-white p-3.5 sm:p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h3 className="text-sm font-bold flex items-center gap-1.5 leading-tight">
                  Mehfilo AI Advisor
                  <span className="bg-white/20 text-[10px] text-emerald-100 font-medium px-1.5 py-0.2 rounded">
                    Assistant
                  </span>
                </h3>
                <p className="text-[10px] text-emerald-100/80">Har Event, Sab Kuch Ek Jagah</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-full text-emerald-100 hover:text-white hover:bg-white/10 transition"
              aria-label="Close AI Chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Presets */}
          <div className="bg-[#FAF9F6] p-2 border-b border-[#E5E2D9] flex gap-1.5 overflow-x-auto no-scrollbar">
            {PRESET_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q)}
                className="whitespace-nowrap bg-white hover:bg-[#F3F1EB] border border-[#E5E2D9] hover:border-[#065F46] text-[11px] text-[#1F2933] hover:text-[#065F46] px-2.5 py-1 rounded-full transition shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF9F6]">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={index}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-6 h-6 rounded-full bg-[#065F46] text-white flex items-center justify-center shrink-0 text-xs mt-1 font-serif">
                      م
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-[#065F46] text-white rounded-br-none shadow-xs'
                        : 'bg-white text-[#1F2933] border border-[#E5E2D9] rounded-bl-none shadow-xs'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {isUser && (
                    <div className="w-6 h-6 rounded-full bg-[#E5E2D9] text-[#1F2933] flex items-center justify-center shrink-0 text-xs mt-1">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              );
            })}
            {loading && (
              <div className="flex gap-2 items-center text-xs text-[#667085] bg-white border border-[#E5E2D9] rounded-xl px-3 py-2 w-fit">
                <Loader2 className="w-4 h-4 text-[#065F46] animate-spin" />
                <span>Mehfilo Assistant is thinking...</span>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-[#E5E2D9] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English or Roman Urdu..."
              className="flex-1 text-xs border border-[#E5E2D9] rounded-xl px-3.5 py-2 outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition bg-[#FAF9F6] focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-[#065F46] hover:bg-[#044E39] disabled:opacity-40 text-white p-2.5 rounded-xl transition shadow-xs"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
