import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 300;

interface ElevenLabsWord {
  text: string;
  start: number;
  end: number;
  type: "word" | "spacing" | "audio_event";
  speaker_id?: string;
}

interface ElevenLabsSttResponse {
  text: string;
  language_code?: string;
  words?: ElevenLabsWord[];
}

function formatTranscript(data: ElevenLabsSttResponse): string {
  const words = data.words;
  if (!words || words.length === 0) {
    return data.text ?? "";
  }

  const lines: string[] = [];
  let currentSpeaker: string | null = null;
  let currentLine: string[] = [];

  const speakerLabel = (id: string | undefined) => {
    if (!id) return "Speaker";
    const match = id.match(/(\d+)/);
    if (!match) return id;
    const n = parseInt(match[1], 10);
    return n === 0 ? "Speaker A (likely trainer)" : `Speaker B (likely client)`;
  };

  for (const word of words) {
    if (word.type === "audio_event") continue;
    const speaker = word.speaker_id ?? "unknown";
    if (speaker !== currentSpeaker) {
      if (currentLine.length > 0 && currentSpeaker !== null) {
        lines.push(`${speakerLabel(currentSpeaker)}: ${currentLine.join("").trim()}`);
      }
      currentSpeaker = speaker;
      currentLine = [];
    }
    currentLine.push(word.text);
  }
  if (currentLine.length > 0 && currentSpeaker !== null) {
    lines.push(`${speakerLabel(currentSpeaker)}: ${currentLine.join("").trim()}`);
  }

  return lines.join("\n");
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing ELEVENLABS_API_KEY. Add it in your Vercel project settings." },
      { status: 500 },
    );
  }

  let incomingForm: FormData;
  try {
    incomingForm = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data with an 'audio' field." }, { status: 400 });
  }

  const audio = incomingForm.get("audio");
  if (!audio || !(audio instanceof File)) {
    return NextResponse.json({ error: "No audio file provided." }, { status: 400 });
  }

  const outgoingForm = new FormData();
  outgoingForm.append("file", audio, audio.name || "session-audio");
  outgoingForm.append("model_id", "scribe_v2");
  outgoingForm.append("diarize", "true");
  outgoingForm.append("num_speakers", "2");
  outgoingForm.append("tag_audio_events", "false");

  let response: Response;
  try {
    response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
      },
      body: outgoingForm,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Could not reach ElevenLabs: ${err instanceof Error ? err.message : "unknown error"}` },
      { status: 502 },
    );
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    return NextResponse.json(
      { error: `ElevenLabs transcription failed (${response.status}): ${errText.slice(0, 500)}` },
      { status: 502 },
    );
  }

  const data = (await response.json()) as ElevenLabsSttResponse;
  const transcript = formatTranscript(data);

  if (!transcript.trim()) {
    return NextResponse.json({ error: "ElevenLabs returned an empty transcript." }, { status: 502 });
  }

  return NextResponse.json({ transcript });
}
