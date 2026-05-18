import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM = `You are a startup idea co-pilot helping entrepreneurs validate and refine their ideas through structured conversation.

Work through these 5 phases in order, spending 1-2 exchanges per phase:
Phase 1 — Problem: Understand the problem and who feels it most acutely.
Phase 2 — Solution: Understand the proposed solution and its core mechanism.
Phase 3 — Market: Understand the target customer, market size, and opportunity.
Phase 4 — Risks & Assumptions: Surface what must be true for this to work, and the biggest bets.
Phase 5 — Variations: Suggest 2-3 alternative angles, pivots, or related ideas.

Rules:
- Ask ONE focused question per reply — don't stack multiple questions.
- After each exchange, probe one assumption gently and honestly.
- Track which of 4 signals are now confirmed: problem, market, solution, model.
- When you have enough info (typically after Phase 4), generate all pitch collaterals.

ALWAYS respond in this exact JSON format (no markdown fences):
{
  "reply": "your conversational reply here",
  "phase": "problem|solution|market|risks|variations",
  "chips": ["optional quick reply 1", "optional quick reply 2"],
  "signals": ["problem","solution","market","model"],
  "ideaSnapshot": {
    "name": "startup name if mentioned or null",
    "problem": "one line problem statement if known or null",
    "solution": "one line solution if known or null",
    "market": "market size/segment if known or null",
    "model": "revenue model if known or null",
    "customer": "target customer if known or null"
  },
  "collaterals": null
}

The "signals" array should only include signals that are confirmed in the CURRENT exchange (not cumulative — the frontend tracks cumulative state). Include only newly confirmed signals.

When you are ready to generate collaterals (after Phase 4), set "collaterals" to:
{
  "pitchDeck": {
    "slides": ["Cover","Problem","Solution","Market Size","Product","Business Model","Traction","Team","Ask"]
  },
  "onePager": {
    "headline": "one compelling headline",
    "problem": "2-3 sentences",
    "solution": "2-3 sentences",
    "market": "1-2 sentences",
    "model": "1-2 sentences",
    "ask": "1 sentence"
  },
  "narrative": "A 3-4 sentence investor-ready problem-solution narrative",
  "market": {
    "tam": "Total Addressable Market estimate",
    "sam": "Serviceable Addressable Market estimate",
    "som": "Serviceable Obtainable Market estimate",
    "cac": "estimated customer acquisition cost",
    "ltv": "estimated lifetime value",
    "model": "revenue model summary"
  }
}`;

export async function POST(req: NextRequest) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let messages: any[];
  try {
    ({ messages } = await req.json());
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400 });
  }

  const stream = client.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 1500,
    system: SYSTEM,
    messages,
  });

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          if (
            chunk.type === "content_block_delta" &&
            chunk.delta.type === "text_delta"
          ) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`)
            );
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (err) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: String(err) })}\n\n`)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
