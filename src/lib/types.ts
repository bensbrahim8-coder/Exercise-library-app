export type ProcessStage =
  | "idle"
  | "uploading"
  | "transcribing"
  | "generating"
  | "done"
  | "error";

export interface GeneratedDocs {
  compDoc: string;
  leadFile: string;
  followUp: string;
}

export interface GenerateResult {
  docs: GeneratedDocs | null;
  /** Raw text from Claude if JSON parsing failed — nothing is lost. */
  raw: string | null;
  transcript: string;
}

export type ResultTab = "compDoc" | "leadFile" | "followUp";

export const TAB_LABELS: Record<ResultTab, string> = {
  compDoc: "Filled Comp Session Doc",
  leadFile: "Lead File",
  followUp: "Follow-up Text",
};
