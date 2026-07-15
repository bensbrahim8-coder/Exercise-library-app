"use client";

import Button from "./Button";

interface RawFallbackProps {
  title: string;
  message: string;
  content: string;
  onRetry: () => void;
  retrying?: boolean;
}

export default function RawFallback({ title, message, content, onRetry, retrying }: RawFallbackProps) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-red-500/40 bg-red-500/5 p-4">
      <div>
        <p className="font-anton text-lg text-red-400">{title}</p>
        <p className="text-sm text-white/70 mt-1">{message} Nothing is lost &mdash; the raw output is below.</p>
      </div>

      <div className="rounded-lg border border-white/15 bg-black/40 p-4 max-h-[50vh] overflow-y-auto">
        <pre className="whitespace-pre-wrap break-words font-oswald text-sm leading-relaxed">{content}</pre>
      </div>

      <Button type="button" onClick={onRetry} disabled={retrying}>
        {retrying ? "Retrying…" : "Retry"}
      </Button>
    </div>
  );
}
