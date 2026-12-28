import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  X,
  Send,
  Trash2,
  Copy,
  Check,
  Sparkles,
  Lightbulb,
  User,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import {
  createWelcomeMessage,
  generateAssistantReply,
} from '../utils/assistantEngine.js';

function CodeSnippet({ label, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  return (
    <div className="mt-2 rounded-md border border-[#30363d] bg-[#010409] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#21262d] bg-[#0d1117] px-2.5 py-1 text-[10px] text-[#8b949e]">
        <span className="truncate">{label || 'Example'}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy example code"
          className="inline-flex items-center gap-1 text-cyan-400 hover:underline shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#3fb950]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#e6edf3]">
        {code}
      </pre>
    </div>
  );
}

export default function AIHelpAssistant({ githubUsername = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useLocalStorage(
    'oss_starter_ai_chat_v1',
    () => [createWelcomeMessage(githubUsername)]
  );

  const endRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 60);
    }
  }, [isOpen, messages, isTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const sendMessage = (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      createdAt: new Date().toISOString(),
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    typingTimerRef.current = setTimeout(() => {
      const reply = generateAssistantReply(text, { githubUsername });
      setMessages((prev) => [...prev, reply]);
      setIsTyping(false);
    }, 280);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClearChat = () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setIsTyping(false);
    setMessages([createWelcomeMessage(githubUsername)]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Help Assistant"
          className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2 rounded-full border border-cyan-400/50 bg-gradient-to-r from-[#0c1a2e] via-[#161b22] to-[#0f2419] px-4 py-3 text-sm font-semibold text-[#e6edf3] shadow-xl shadow-cyan-500/15 hover:border-[#3fb950] hover:shadow-cyan-400/25 transition-all"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-[#3fb950] text-[#0d1117]">
            <Bot className="h-4 w-4" />
          </span>
          <span className="hidden sm:inline bg-gradient-to-r from-cyan-300 to-[#3fb950] bg-clip-text text-transparent">
            AI Help
          </span>
        </button>
      )}

      {/* Responsive Chat Drawer */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="AI Help Assistant"
          className="fixed inset-x-2 bottom-2 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 flex flex-col h-[82vh] sm:h-[580px] sm:w-[410px] max-h-[88vh] rounded-2xl border border-[#30363d] bg-[#0d1117] shadow-2xl shadow-black/70 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#21262d] bg-gradient-to-r from-[#0c1a2e] via-[#161b22] to-[#0d1b14] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/25 to-[#238636]/25 text-cyan-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#e6edf3] truncate">
                  AI Help Assistant
                </h2>
                <p className="text-[11px] text-[#3fb950] truncate flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3fb950]" />
                  GitHub &amp; Coding Guide
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClearChat}
                title="Clear chat history"
                aria-label="Clear chat"
                className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#161b22] px-2 py-1.5 text-[11px] font-medium text-[#8b949e] hover:text-[#f85149] hover:border-[#f85149]/40 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Clear</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI Help Assistant"
                className="rounded-md p-1.5 text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#21262d] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5">
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex items-end justify-end gap-2">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm border border-cyan-400/30 bg-[#1f6feb]/25 px-3.5 py-2 text-xs leading-relaxed text-[#e6edf3] whitespace-pre-wrap break-words">
                      {msg.text}
                    </div>
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#30363d] bg-[#161b22] text-[#8b949e]">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-2">
                  <div className="flex h-6 w-6 shrink-0 mt-0.5 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-[#30363d] bg-[#161b22] p-3 text-xs text-[#c9d1d9] space-y-2">
                    {msg.title && (
                      <div className="text-[13px] font-semibold text-[#e6edf3]">
                        {msg.title}
                      </div>
                    )}
                    {msg.summary && (
                      <p className="leading-relaxed text-[#c9d1d9]">{msg.summary}</p>
                    )}

                    {Array.isArray(msg.steps) && msg.steps.length > 0 && (
                      <ol className="list-decimal pl-4 space-y-1 text-[#c9d1d9] leading-relaxed">
                        {msg.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    )}

                    {msg.codeExample && (
                      <CodeSnippet label={msg.codeLabel} code={msg.codeExample} />
                    )}

                    {msg.tip && (
                      <div className="flex items-start gap-1.5 rounded-md border border-[#2ea043]/30 bg-[#238636]/10 px-2.5 py-1.5 text-[11px] text-[#3fb950]">
                        <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span className="leading-snug">{msg.tip}</span>
                      </div>
                    )}

                    {Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => sendMessage(suggestion)}
                            className="rounded-full border border-cyan-400/30 bg-[#0d1117] px-2.5 py-1 text-[10px] font-medium text-cyan-300 hover:border-[#3fb950]/60 hover:text-[#3fb950] transition-colors text-left"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-[#8b949e]" role="status">
                <div className="flex h-6 w-6 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="inline-flex items-center gap-1 rounded-full border border-[#30363d] bg-[#161b22] px-3 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3fb950] animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-[#21262d] bg-[#010409] p-3 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Git, PRs, issues, or coding..."
              aria-label="Ask AI Help Assistant"
              className="flex-1 min-w-0 rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-2 text-xs text-[#e6edf3] placeholder-[#6e7681] focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-cyan-500 to-[#238636] text-white hover:from-cyan-400 hover:to-[#2ea043] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
