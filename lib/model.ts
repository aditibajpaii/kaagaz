import { ReadError } from "./register";

export type ModelConfig = { baseUrl: string; apiKey: string; model: string };
export type Strategy = "rows" | "days";

const INSTRUCTIONS = `You transcribe photos of handwritten paper records kept by small Indian NGOs. There are two kinds of page.
1. An attendance register: a header with the centre name and the dates, one row per child with one mark per date (P present, A absent), and a bottom row "Total present" with a handwritten number for each date.
2. A reading-check sheet: a header with the centre name and one date, then one row per child with a reading level: Beginner, Letter, Word, Paragraph or Story.
Copy exactly what is written. Never correct, infer, count or complete anything. If a mark or level is smudged, crossed out, ambiguous, or you are not certain, write "?". If a handwritten total is unclear, write null. Never guess. Copy the handwritten totals; do not compute them.
Answer with JSON only, in exactly one of these shapes:
{"kind":"attendance","centre":"Rampur","dates":["2026-11-02"],"rows":[{"name":"Asha K","marks":["P"]}],"totals":[12]}
{"kind":"reading","centre":"Rampur","date":"2026-09-01","rows":[{"name":"Asha K","level":"Word"}]}
Write dates as YYYY-MM-DD. Keep rows in page order. Each marks array has exactly one entry per date. Never put the "Total present" row in rows.`;

const STRATEGY: Record<Strategy, string> = {
  rows: "Read the page one child at a time, left to right along each row.",
  days: "Read the page one date column at a time, top to bottom, then assemble the rows.",
};

export function modelConfig(env: NodeJS.ProcessEnv = process.env): ModelConfig | null {
  const apiKey = env.AI_API_KEY;
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: env.AI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta/openai",
    model: env.AI_MODEL ?? "gemini-3.5-flash-lite",
  };
}

function jsonFrom(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new ReadError("The reading service did not answer with JSON");
  return JSON.parse(text.slice(start, end + 1));
}

export async function readPhoto(config: ModelConfig, image: string, strategy: Strategy): Promise<unknown> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: INSTRUCTIONS },
        {
          role: "user",
          content: [
            { type: "text", text: STRATEGY[strategy] },
            { type: "image_url", image_url: { url: image } },
          ],
        },
      ],
    }),
  });
  if (response.status === 429 || response.status === 503) {
    throw new ReadError("The reading service is busy right now. Try this photo again in a minute.");
  }
  if (!response.ok) throw new ReadError(`The reading service answered ${response.status}`);
  const body = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
  const text = body.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new ReadError("The reading service sent an empty answer");
  return jsonFrom(text);
}
