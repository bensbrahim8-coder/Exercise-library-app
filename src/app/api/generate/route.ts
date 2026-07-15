import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt, buildUserPrompt } from "@/lib/prompt";
import type { GeneratedDocs } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const MODEL = "claude-sonnet-4-6";

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

function parseDocs(raw: string): GeneratedDocs | null {
  try {
    const cleaned = stripCodeFences(raw);
    const parsed = JSON.parse(cleaned) as Partial<GeneratedDocs>;
    if (
      typeof parsed.compDoc === "string" &&
      typeof parsed.leadFile === "string" &&
      typeof parsed.followUp === "string"
    ) {
      return {
        compDoc: parsed.compDoc,
        leadFile: parsed.leadFile,
        followUp: parsed.followUp,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY. Add it in your Vercel project settings." },
      { status: 500 },
    );
  }

  let body: { transcript?: string; notes?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON body with a 'transcript' field." }, { status: 400 });
  }

  const transcript = body.transcript?.trim();
  if (!transcript) {
    return NextResponse.json({ error: "No transcript provided." }, { status: 400 });
  }
  const notes = body.notes ?? "";

  const client = new Anthropic({ apiKey });

  let message;
  try {
    message = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: buildSystemPrompt(),
      messages: [{ role: "user", content: buildUserPrompt(transcript, notes) }],
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Anthropic request failed: ${err instanceof Error ? err.message : "unknown error"}` },
      { status: 502 },
    );
  }

  const textBlock = message.content.find((b) => b.type === "text");
  const rawText = textBlock && textBlock.type === "text" ? textBlock.text : "";

  if (!rawText.trim()) {
    return NextResponse.json({ error: "Claude returned an empty response.", raw: "" }, { status: 502 });
  }

  const docs = parseDocs(rawText);

  if (!docs) {
    return NextResponse.json({ docs: null, raw: rawText });
  }

  return NextResponse.json({ docs, raw: rawText });
}
