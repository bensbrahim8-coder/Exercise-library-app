"use client";

import { useState } from "react";
import Button from "./Button";
import { GeneratedDocs, ResultTab, TAB_LABELS } from "@/lib/types";

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function CopyDownloadRow({ text, filename }: { text: string; filename: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard API unavailable — silently ignore, the text is still visible to select manually
    }
  };

  return (
    <div className="flex gap-3">
      <Button type="button" variant="secondary" onClick={handleCopy} className="flex-1">
        {copied ? "Copied!" : "Copy"}
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={() => download(filename, text)}
        className="flex-1"
      >
        Download .md
      </Button>
    </div>
  );
}

export default function ResultsTabs({ docs }: { docs: GeneratedDocs }) {
  const tabs: ResultTab[] = ["compDoc", "leadFile", "followUp"];
  const [active, setActive] = useState<ResultTab>("compDoc");

  const filenames: Record<ResultTab, string> = {
    compDoc: "comp-session-doc.md",
    leadFile: "lead-file.md",
    followUp: "follow-up-text.md",
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActive(tab)}
            className={`shrink-0 rounded-lg px-4 py-3 text-sm font-oswald font-semibold uppercase tracking-wide transition-colors ${
              active === tab
                ? "bg-brand-green text-black"
                : "bg-white/5 text-white/70 hover:bg-white/10"
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>

      <CopyDownloadRow text={docs[active]} filename={filenames[active]} />

      <div className="rounded-lg border border-white/15 bg-white/5 p-4 max-h-[60vh] overflow-y-auto">
        <pre className="whitespace-pre-wrap break-words font-oswald text-sm leading-relaxed">
          {docs[active]}
        </pre>
      </div>
    </div>
  );
}
