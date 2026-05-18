"use client";

import { Signal } from "@/lib/types";

const SIGNAL_LABELS: Record<Signal, string> = {
  problem: "Problem defined",
  market: "Market sized",
  solution: "Solution shaped",
  model: "Business model",
};

interface SidebarProps {
  signals: Set<Signal>;
  activeTab: "chat" | "collaterals";
  collateralsReady: number;
  onTabChange: (tab: "chat" | "collaterals") => void;
}

export default function Sidebar({
  signals,
  activeTab,
  collateralsReady,
  onTabChange,
}: SidebarProps) {
  const pct = Math.round((signals.size / 4) * 100);
  const scoreLabel =
    pct === 0
      ? "Start your idea above"
      : pct < 50
      ? "Keep going!"
      : pct < 100
      ? "Shaping up nicely"
      : "Pitch ready!";

  return (
    <aside className="w-52 min-w-[208px] flex flex-col border-r border-gray-200 bg-gray-50">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-blue-600 text-lg">🚀</span>
          <span className="text-sm font-medium text-gray-900">Idea Co-pilot</span>
        </div>
        <p className="text-[11px] text-gray-400 mt-0.5 pl-7">for startups & ventures</p>
      </div>

      {/* Nav */}
      <nav className="px-2 pt-3">
        <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider px-2 pb-1.5">
          Workspace
        </p>
        <button
          onClick={() => onTabChange("chat")}
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
            activeTab === "chat"
              ? "bg-white text-gray-900 font-medium shadow-sm"
              : "text-gray-600 hover:bg-white hover:text-gray-900"
          }`}
        >
          <span>💬</span> Ideation chat
        </button>
        <button
          onClick={() => onTabChange("collaterals")}
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors mt-0.5 ${
            activeTab === "collaterals"
              ? "bg-white text-gray-900 font-medium shadow-sm"
              : "text-gray-600 hover:bg-white hover:text-gray-900"
          }`}
        >
          <span>📄</span> Pitch collaterals
          {collateralsReady > 0 && (
            <span className="ml-auto text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">
              {collateralsReady}
            </span>
          )}
        </button>
      </nav>

      {/* Signals */}
      <div className="px-2 pt-4">
        <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider px-2 pb-1.5">
          Idea signals
        </p>
        {(Object.keys(SIGNAL_LABELS) as Signal[]).map((s) => (
          <div
            key={s}
            className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-sm ${
              signals.has(s) ? "text-gray-900" : "text-gray-500"
            }`}
          >
            <span className={signals.has(s) ? "text-green-500" : "text-gray-300"}>
              {signals.has(s) ? "✓" : "○"}
            </span>
            {SIGNAL_LABELS[s]}
          </div>
        ))}
      </div>

      {/* Pitch readiness */}
      <div className="mt-auto px-3 py-3 border-t border-gray-200">
        <p className="text-[11px] text-gray-400 mb-1.5">Pitch readiness</p>
        <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-[11px] text-gray-500 mt-1">
          {pct}% — {scoreLabel}
        </p>
      </div>
    </aside>
  );
}
