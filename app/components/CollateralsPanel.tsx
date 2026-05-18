"use client";

import { useState } from "react";
import { Collaterals } from "@/lib/types";

interface CollateralsPanelProps {
  collaterals: Collaterals | null;
  onFollowUp: (prompt: string) => void;
}

function Card({
  icon,
  title,
  status,
  children,
}: {
  icon: string;
  title: string;
  status: "ready" | "pending";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200 text-left hover:bg-gray-100 transition-colors"
      >
        <span className="text-lg">{icon}</span>
        <span className="text-sm font-medium text-gray-900 flex-1">{title}</span>
        <span
          className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
            status === "ready"
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-400"
          }`}
        >
          {status === "ready" ? "Ready" : "Pending"}
        </span>
        <span className="text-gray-400 text-xs">{open ? "▲" : "▼"}</span>
      </button>
      {open && <div className="px-4 py-4 text-sm text-gray-600">{children}</div>}
    </div>
  );
}

function PendingMsg({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
      <span className="text-3xl">{icon}</span>
      <p className="text-xs text-center">{label}</p>
    </div>
  );
}

export default function CollateralsPanel({
  collaterals,
  onFollowUp,
}: CollateralsPanelProps) {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
      {/* Pitch deck */}
      <Card icon="📊" title="Pitch deck outline" status={collaterals ? "ready" : "pending"}>
        {collaterals ? (
          <>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {collaterals.pitchDeck.slides.map((s) => (
                <div
                  key={s}
                  className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-center text-xs text-gray-700"
                >
                  {s}
                </div>
              ))}
            </div>
            <button
              onClick={() => onFollowUp("Generate the full content for each pitch deck slide")}
              className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              ✦ Expand slides
            </button>
          </>
        ) : (
          <PendingMsg icon="📊" label="Complete ideation chat to generate your pitch deck" />
        )}
      </Card>

      {/* One-pager */}
      <Card icon="📝" title="One-pager / executive summary" status={collaterals ? "ready" : "pending"}>
        {collaterals ? (
          <>
            <div className="space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-1">
                  Headline
                </p>
                <p className="text-sm font-medium text-gray-900">{collaterals.onePager.headline}</p>
              </div>
              {(
                [
                  ["Problem", collaterals.onePager.problem],
                  ["Solution", collaterals.onePager.solution],
                  ["Market", collaterals.onePager.market],
                  ["Business model", collaterals.onePager.model],
                  ["The ask", collaterals.onePager.ask],
                ] as [string, string][]
              ).map(([label, value]) => (
                <div key={label}>
                  <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-0.5">
                    {label}
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed">{value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => onFollowUp("Format this as a full investor one-pager document")}
              className="mt-3 text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              ✦ Full document
            </button>
          </>
        ) : (
          <PendingMsg icon="📝" label="Complete ideation chat to generate your one-pager" />
        )}
      </Card>

      {/* Narrative */}
      <Card icon="💬" title="Problem–solution narrative" status={collaterals ? "ready" : "pending"}>
        {collaterals ? (
          <>
            <blockquote className="border-l-2 border-gray-300 pl-3 text-gray-700 italic leading-relaxed text-sm">
              {collaterals.narrative}
            </blockquote>
            <button
              onClick={() => onFollowUp("Refine and expand the problem-solution narrative")}
              className="mt-3 text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              ✦ Refine narrative
            </button>
          </>
        ) : (
          <PendingMsg icon="💬" label="Complete ideation chat to generate your narrative" />
        )}
      </Card>

      {/* Market sizing */}
      <Card icon="📈" title="Market sizing & unit economics" status={collaterals ? "ready" : "pending"}>
        {collaterals ? (
          <>
            <div className="space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-1.5">
                  Market sizing
                </p>
                <table className="w-full text-xs">
                  <tbody>
                    {(
                      [
                        ["TAM", collaterals.market.tam],
                        ["SAM", collaterals.market.sam],
                        ["SOM", collaterals.market.som],
                      ] as [string, string][]
                    ).map(([k, v]) => (
                      <tr key={k} className="border-b border-gray-100 last:border-0">
                        <td className="py-1.5 text-gray-500">{k}</td>
                        <td className="py-1.5 text-gray-900 text-right">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-1.5">
                  Unit economics
                </p>
                <table className="w-full text-xs">
                  <tbody>
                    {(
                      [
                        ["CAC estimate", collaterals.market.cac],
                        ["LTV estimate", collaterals.market.ltv],
                        ["Revenue model", collaterals.market.model],
                      ] as [string, string][]
                    ).map(([k, v]) => (
                      <tr key={k} className="border-b border-gray-100 last:border-0">
                        <td className="py-1.5 text-gray-500">{k}</td>
                        <td className="py-1.5 text-gray-900 text-right">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <button
              onClick={() => onFollowUp("Build a detailed financial model with 3-year projections")}
              className="mt-3 text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              ✦ Full financial model
            </button>
          </>
        ) : (
          <PendingMsg icon="📈" label="Complete ideation chat to generate market sizing" />
        )}
      </Card>
    </div>
  );
}
