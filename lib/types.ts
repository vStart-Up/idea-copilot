export type Phase = "problem" | "solution" | "market" | "risks" | "variations";
export type Signal = "problem" | "market" | "solution" | "model";

export interface IdeaSnapshot {
  name: string | null;
  problem: string | null;
  solution: string | null;
  market: string | null;
  model: string | null;
  customer: string | null;
}

export interface Collaterals {
  pitchDeck: { slides: string[] };
  onePager: {
    headline: string;
    problem: string;
    solution: string;
    market: string;
    model: string;
    ask: string;
  };
  narrative: string;
  market: {
    tam: string;
    sam: string;
    som: string;
    cac: string;
    ltv: string;
    model: string;
  };
}

export interface AiResponse {
  reply: string;
  phase: Phase;
  chips: string[];
  signals: Signal[];
  ideaSnapshot: IdeaSnapshot;
  collaterals: Collaterals | null;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
