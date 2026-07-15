"use client";

import { useCallback, useState } from "react";
import Header from "@/components/Header";
import RecordControls, { AudioSelection } from "@/components/RecordControls";
import ProgressSteps from "@/components/ProgressSteps";
import ResultsTabs from "@/components/ResultsTabs";
import RawFallback from "@/components/RawFallback";
import Button from "@/components/Button";
import type { GeneratedDocs, ProcessStage } from "@/lib/types";

function uploadWithProgress(url: string, formData: FormData, onUploadComplete: () => void) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.loaded >= e.total) {
        onUploadComplete();
      }
    };
    xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText });
    xhr.onerror = () => reject(new Error("Network error while uploading."));
    xhr.send(formData);
  });
}

export default function Home() {
  const [selection, setSelection] = useState<AudioSelection | null>(null);
  const [notes, setNotes] = useState("");
  const [stage, setStage] = useState<ProcessStage>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [docs, setDocs] = useState<GeneratedDocs | null>(null);
  const [rawGenerateText, setRawGenerateText] = useState<string | null>(null);
  const [generateFailed, setGenerateFailed] = useState(false);

  const runGenerate = useCallback(async (transcriptText: string, notesText: string) => {
    setStage("generating");
    setErrorMessage(null);
    setGenerateFailed(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcriptText, notes: notesText }),
      });
      const body = await res.json();
      if (!res.ok) {
        setGenerateFailed(true);
        setErrorMessage(body.error || "Document generation failed.");
        setStage("error");
        return;
      }
      if (body.docs) {
        setDocs(body.docs as GeneratedDocs);
        setRawGenerateText(null);
        setStage("done");
      } else {
        setDocs(null);
        setRawGenerateText(body.raw ?? "");
        setGenerateFailed(true);
        setStage("error");
      }
    } catch (err) {
      setGenerateFailed(true);
      setErrorMessage(err instanceof Error ? err.message : "Document generation failed.");
      setStage("error");
    }
  }, []);

  const handleProcess = useCallback(async () => {
    if (!selection) return;
    setErrorMessage(null);
    setDocs(null);
    setRawGenerateText(null);
    setTranscript(null);
    setGenerateFailed(false);
    setStage("uploading");

    const formData = new FormData();
    formData.append("audio", selection.blob, selection.fileName);

    try {
      const { status, body } = await uploadWithProgress("/api/transcribe", formData, () =>
        setStage("transcribing"),
      );
      const parsed = JSON.parse(body);
      if (status < 200 || status >= 300) {
        setErrorMessage(parsed.error || "Transcription failed.");
        setStage("error");
        return;
      }
      setTranscript(parsed.transcript as string);
      await runGenerate(parsed.transcript as string, notes);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Transcription failed.");
      setStage("error");
    }
  }, [selection, notes, runGenerate]);

  const handleRetryGenerate = useCallback(() => {
    if (transcript) runGenerate(transcript, notes);
  }, [transcript, notes, runGenerate]);

  const isBusy = stage === "uploading" || stage === "transcribing" || stage === "generating";

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-8 px-4 pb-16">
      <Header />

      <section className="flex flex-col gap-4">
        <h2 className="font-anton text-xl text-brand-green">1. Session audio</h2>
        <RecordControls disabled={isBusy} onSelect={setSelection} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-anton text-xl text-brand-green">2. Post-session notes</h2>
        <p className="text-sm text-white/60">
          Movement findings and session outcome &mdash; things the audio won&apos;t capture.
        </p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={isBusy}
          rows={6}
          placeholder="e.g. Overhead squat showed limited ankle mobility, valgus collapse on single-leg work. Signed for the 12-week strength block starting Monday 9am, paid via card..."
          className="w-full rounded-lg border border-white/15 bg-white/5 p-4 text-base font-oswald placeholder:text-white/30 focus:border-brand-green focus:outline-none disabled:opacity-40"
        />
      </section>

      <section className="flex flex-col gap-4">
        <Button
          type="button"
          onClick={handleProcess}
          disabled={!selection || isBusy}
          className="w-full text-lg"
        >
          {isBusy ? "Processing…" : "Process Session"}
        </Button>
        {!selection && !isBusy && (
          <p className="text-center text-sm text-white/50 -mt-2">Record or upload audio above to enable this.</p>
        )}

        <ProgressSteps stage={stage} />

        {stage === "error" && !generateFailed && (
          <div className="flex flex-col gap-3 rounded-lg border border-red-500/40 bg-red-500/5 p-4">
            <p className="text-red-400 font-anton text-lg">Something went wrong</p>
            <p className="text-sm text-white/70">{errorMessage}</p>
            <Button type="button" onClick={handleProcess}>
              Try again
            </Button>
          </div>
        )}

        {stage === "error" && generateFailed && transcript && (
          <RawFallback
            title={rawGenerateText ? "Couldn't parse the generated documents" : "Couldn't generate documents"}
            message={errorMessage ?? "The document generation step failed."}
            content={rawGenerateText ?? transcript}
            onRetry={handleRetryGenerate}
          />
        )}
      </section>

      {stage === "done" && docs && (
        <section className="flex flex-col gap-4">
          <h2 className="font-anton text-xl text-brand-green">3. Results</h2>
          <ResultsTabs docs={docs} />
        </section>
      )}
    </main>
  );
}
