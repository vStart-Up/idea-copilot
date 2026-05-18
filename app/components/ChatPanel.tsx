"use client";

import { useEffect, useRef } from "react";
import { ChatMessage } from "@/lib/types";

interface BubbleMessage {
  role: "user" | "assistant";
  text: string;
  chips?: string[];
  streaming?: boolean;
}

interface ChatPanelProps {
  messages: BubbleMessage[];
  isStreaming: boolean;
  onSend: (text: string) => void;
}

const PHASE_LABELS: Record<string, string> = {
  problem: "Phase 1 · Problem",
  solution: "Phase 2 · Solution",
  market: "Phase 3 · Market",
  risks: "Phase 4 · Risks",
  variations: "Phase 5 · Variations",
};

export default function ChatPanel({ messages, isStreaming, onSend }: ChatPanelProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function submit() {
    const text = inputRef.current?.value.trim();
    if (!text || isStreaming) return;
    inputRef.current!.value = "";
    onSend(text);
  }

  function useChip(text: string) {
    if (isStreaming) return;
    onSend(text);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2.5 max-w-[88%] ${
              msg.role === "user" ? "self-end flex-row-reverse" : "self-start"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                msg.role === "assistant"
                  ? "bg-blue-100 text-blue-600"
                  : "bg-gray-100 text-gray-500 border border-gray-200"
              }`}
            >
              {msg.role === "assistant" ? "🚀" : "👤"}
            </div>
            <div>
              <div
                className={`px-3 py-2 text-sm leading-relaxed ${
                  msg.role === "assistant"
                    ? "bg-white border border-gray-200 rounded-tl rounded-tr-xl rounded-br-xl rounded-bl-xl text-gray-800"
                    : "bg-blue-50 border border-blue-100 rounded-tl-xl rounded-tr rounded-br-xl rounded-bl-xl text-gray-800"
                }`}
              >
                {msg.text}
                {msg.streaming && (
                  <span className="inline-flex gap-0.5 ml-1 align-middle">
                    <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                  </span>
                )}
              </div>
              {msg.chips && msg.chips.length > 0 && !isStreaming && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {msg.chips.map((c, j) => (
                    <button
                      key={j}
                      onClick={() => useChip(c)}
                      className="px-2.5 py-1 text-xs border border-gray-200 rounded-full text-gray-600 hover:border-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-colors bg-white"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator when streaming but no text yet */}
        {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex gap-2.5 self-start">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs bg-blue-100 text-blue-600">
              🚀
            </div>
            <div className="bg-white border border-gray-200 rounded-xl px-3 py-2.5">
              <div className="flex gap-1 items-center">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-gray-200 flex gap-2 items-end">
        <textarea
          ref={inputRef}
          rows={1}
          placeholder="Describe your startup idea..."
          onKeyDown={handleKey}
          disabled={isStreaming}
          className="flex-1 resize-none px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 bg-white text-gray-800 placeholder-gray-400 disabled:opacity-60 max-h-32 overflow-y-auto"
          style={{ lineHeight: "1.5" }}
          onInput={(e) => {
            const el = e.currentTarget;
            el.style.height = "auto";
            el.style.height = Math.min(el.scrollHeight, 128) + "px";
          }}
        />
        <button
          onClick={submit}
          disabled={isStreaming}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors disabled:opacity-50 flex items-center gap-1.5 bg-white"
        >
          <span>↑</span> Send
        </button>
      </div>
    </div>
  );
}
