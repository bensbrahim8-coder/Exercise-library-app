"use client";

import type { ProcessStage } from "@/lib/types";

const STEPS: { stage: ProcessStage; label: string }[] = [
  { stage: "uploading", label: "Uploading" },
  { stage: "transcribing", label: "Transcribing" },
  { stage: "generating", label: "Generating documents" },
];

export default function ProgressSteps({ stage }: { stage: ProcessStage }) {
  if (stage === "idle") return null;

  const currentIndex = STEPS.findIndex((s) => s.stage === stage);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-green/40 bg-brand-green/5 p-4">
      {STEPS.map((step, i) => {
        const isDone = stage === "done" || (currentIndex >= 0 && i < currentIndex);
        const isActive = i === currentIndex;
        return (
          <div key={step.stage} className="flex items-center gap-3">
            <span
              className={`w-3 h-3 rounded-full shrink-0 ${
                isDone
                  ? "bg-brand-green"
                  : isActive
                  ? "bg-brand-green animate-pulse-rec"
                  : "bg-white/20"
              }`}
            />
            <span className={`text-sm font-oswald ${isDone || isActive ? "text-white" : "text-white/40"}`}>
              {step.label}
              {isActive && stage !== "done" && "…"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
