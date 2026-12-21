import { z } from "zod";
import { modelConfig, readPhoto } from "@/lib/model";
import { RECORDINGS } from "@/lib/recordings";
import { ReadError, fromPasses, parsePass } from "@/lib/register";
import { isSample, type Sample } from "@/lib/samples";

const MAX_BYTES = 8 * 1024 * 1024;

const recordingSchema = z.object({
  model: z.string(),
  recordedAt: z.string(),
  passes: z.tuple([z.unknown(), z.unknown()]),
});

function recorded(sample: Sample) {
  const recording = recordingSchema.parse(RECORDINGS[sample]);
  const [first, second] = recording.passes.map(parsePass) as [ReturnType<typeof parsePass>, ReturnType<typeof parsePass>];
  return Response.json({
    source: { kind: "recorded", model: recording.model, recordedAt: recording.recordedAt },
    page: fromPasses(first, second),
  });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const sample = form.get("sample");
  if (typeof sample === "string") {
    const base = sample.replace(/\.jpg$/, "");
    return isSample(base) ? recorded(base) : Response.json({ error: "Unknown sample" }, { status: 400 });
  }

  const photo = form.get("photo");
  if (!(photo instanceof File) || !photo.type.startsWith("image/")) {
    return Response.json({ error: "Send one photo of a register or reading sheet" }, { status: 400 });
  }
  if (photo.size > MAX_BYTES) return Response.json({ error: "Photos must be under 8 MB" }, { status: 413 });

  const config = modelConfig();
  if (!config) return Response.json({ error: "Reading your own photos needs an AI key on the server" }, { status: 503 });

  const image = `data:${photo.type};base64,${Buffer.from(await photo.arrayBuffer()).toString("base64")}`;
  try {
    const [rows, days] = await Promise.all([readPhoto(config, image, "rows"), readPhoto(config, image, "days")]);
    const first = parsePass(rows);
    const second = parsePass(days);
    return Response.json({ source: { kind: "live", model: config.model }, passes: [first, second], page: fromPasses(first, second) });
  } catch (error) {
    const message = error instanceof ReadError ? error.message : "The photo could not be read";
    return Response.json({ error: message }, { status: 502 });
  }
}
