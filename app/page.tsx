"use client";

import { useState, useCallback, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import CollateralsPanel from "./components/CollateralsPanel";
import { AiResponse, ChatMessage, Collaterals, Signal } from "@/lib/types";

const STORAGE_KEYS = {
  bubbles:     "idea-copilot:bubbles",
  history:     "idea-copilot:history",
  signals:     "idea-copilot:signals",
  collaterals: "idea-copilot:collaterals",
} as const;

function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

interface BubbleMessage {
  role: "user" | "assistant";
  text: string;
  chips?: string[];
  streaming?: boolean;
}

/** Pull the value of the "reply" key out of a partially-streamed JSON string. */
function extractReplyField(raw: string): string {
  // Try full parse first
  try {
    const obj = JSON.parse(raw.replace(/```json|```/g, "").trim());
    if (obj?.reply) return obj.reply;
  } catch {}
  // Partial parse: find "reply": "..." even if JSON isn't closed yet
  const match = raw.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (match) {
    try {
      return JSON.parse(`"${match[1]}"`);
    } catch {}
  }
  return "";  // nothing readable yet — show blank + cursor
}

const WELCOME: BubbleMessage = {
  role: "assistant",
  text: "Hey! I'm your startup idea co-pilot. I'll walk you through building a comprehensive idea — from the core problem all the way to pitch collaterals. Tell me about the idea you're exploring. Even a rough concept works.",
  chips: ["I have a rough idea", "I know the problem, not the solution", "I have a full concept ready"],
};

export default function Home() {
  const [bubbles, setBubbles] = useState<BubbleMessage[]>(() => {
    const saved = loadFromStorage<BubbleMessage[]>(STORAGE_KEYS.bubbles, [WELCOME]);
    // Clear any half-finished streaming bubble from a previous crash
    return saved.map((b) => ({ ...b, streaming: false }));
  });
  const [history, setHistory] = useState<ChatMessage[]>(() =>
    loadFromStorage<ChatMessage[]>(STORAGE_KEYS.history, [])
  );
  const [signals, setSignals] = useState<Set<Signal>>(() => {
    const arr = loadFromStorage<Signal[]>(STORAGE_KEYS.signals, []);
    return new Set(arr);
  });
  const [collaterals, setCollaterals] = useState<Collaterals | null>(() =>
    loadFromStorage<Collaterals | null>(STORAGE_KEYS.collaterals, null)
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "collaterals">("chat");

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bubbles, JSON.stringify(bubbles));
  }, [bubbles]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.signals, JSON.stringify(Array.from(signals)));
  }, [signals]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.collaterals, JSON.stringify(collaterals));
  }, [collaterals]);

  const resetSession = useCallback(() => {
    if (!confirm("Start a new session? This will clear the current conversation.")) return;
    setBubbles([WELCOME]);
    setHistory([]);
    setSignals(new Set());
    setCollaterals(null);
    setActiveTab("chat");
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  }, []);

  const collateralsReady = collaterals
    ? [collaterals.pitchDeck, collaterals.onePager, collaterals.narrative, collaterals.market].filter(Boolean).length
    : 0;

  const sendMessage = useCallback(
    async (userText: string) => {
      if (isStreaming) return;

      const newHistory: ChatMessage[] = [
        ...history,
        { role: "user", content: userText },
      ];
      setHistory(newHistory);
      setBubbles((prev) => [...prev, { role: "user", text: userText }]);
      setIsStreaming(true);

      setBubbles((prev) => [
        ...prev,
        { role: "assistant", text: "", streaming: true },
      ]);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: newHistory }),
        });

        if (!res.ok || !res.body) {
          const errBody = await res.text().catch(() => "(unreadable)");
          console.error("API route error", res.status, errBody);
          throw new Error(`API ${res.status}: ${errBody}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";   // full JSON being built
        let lineBuffer = "";    // incomplete SSE line buffer

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          // Append newly decoded bytes to the line buffer
          lineBuffer += decoder.decode(value, { stream: true });

          // Process every complete line (terminated by \n)
          const lines = lineBuffer.split("\n");
          // The last element may be incomplete — keep it buffered
          lineBuffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trimEnd();
            if (!trimmed.startsWith("data: ")) continue;
            const payload = trimmed.slice(6);
            if (payload === "[DONE]") break;
            let parsed: { text?: string; error?: string };
            try {
              parsed = JSON.parse(payload);
            } catch {
              // genuinely malformed chunk — skip
              continue;
            }
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.text) {
              accumulated += parsed.text;
              // Extract the "reply" value as it streams so the user sees
              // readable text, not raw JSON. Falls back to full text if not yet parseable.
              const liveReply = extractReplyField(accumulated);
              setBubbles((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "assistant",
                  text: liveReply,
                  streaming: true,
                };
                return updated;
              });
            }
          }
        }

        let parsed: AiResponse | null = null;
        try {
          const clean = accumulated.replace(/```json|```/g, "").trim();
          parsed = JSON.parse(clean);
        } catch {}

        const replyText = parsed?.reply ?? accumulated;
        const chips = parsed?.chips ?? [];

        setBubbles((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: replyText,
            chips,
            streaming: false,
          };
          return updated;
        });

        if (parsed) {
          setHistory((h) => [...h, { role: "assistant", content: accumulated }]);

          if (parsed.signals?.length) {
            setSignals((prev) => {
              const next = new Set(prev);
              parsed!.signals.forEach((s) => next.add(s));
              return next;
            });
          }

          if (parsed.collaterals) {
            setCollaterals(parsed.collaterals);
            setActiveTab("collaterals");
          }
        }
      } catch (err) {
        console.error("sendMessage error:", err);
        setBubbles((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: `Error: ${err instanceof Error ? err.message : String(err)}`,
            streaming: false,
          };
          return updated;
        });
      } finally {
        setIsStreaming(false);
      }
    },
    [history, isStreaming]
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <Sidebar
        signals={signals}
        activeTab={activeTab}
        collateralsReady={collateralsReady}
        onTabChange={setActiveTab}
      />

      <main className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center border-b border-gray-200 bg-white">
          {(["chat", "collaterals"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-gray-900 text-gray-900 font-medium"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab === "chat" ? "💬" : "📄"}{" "}
              {tab === "chat" ? "Ideation" : "Collaterals"}
              {tab === "collaterals" && collateralsReady > 0 && (
                <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full ml-1">
                  {collateralsReady}
                </span>
              )}
            </button>
          ))}
          <button
            onClick={resetSession}
            className="ml-auto mr-3 flex items-center gap-1 px-3 py-1.5 text-xs text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            title="Clear and start a new session"
          >
            ↺ New session
          </button>
        </div>

        {activeTab === "chat" ? (
          <ChatPanel
            messages={bubbles}
            isStreaming={isStreaming}
            onSend={sendMessage}
          />
        ) : (
          <CollateralsPanel
            collaterals={collaterals}
            onFollowUp={(prompt) => {
              setActiveTab("chat");
              sendMessage(prompt);
            }}
          />
        )}
      </main>
    </div>
  );
}
