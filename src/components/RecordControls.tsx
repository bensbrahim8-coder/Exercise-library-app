"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Button from "./Button";
import {
  LARGE_FILE_WARNING_BYTES,
  extensionForMimeType,
  formatDuration,
  formatFileSize,
  isRecordingSupported,
  pickRecorderMimeType,
} from "@/lib/audio";

export interface AudioSelection {
  blob: Blob;
  fileName: string;
  source: "recorded" | "uploaded";
  durationSeconds: number | null;
}

interface RecordControlsProps {
  disabled?: boolean;
  onSelect: (selection: AudioSelection | null) => void;
}

export default function RecordControls({ disabled, onSelect }: RecordControlsProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [selection, setSelection] = useState<AudioSelection | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRecording = useCallback(async () => {
    setMicError(null);

    if (!isRecordingSupported()) {
      setMicError(
        !window.isSecureContext
          ? "Recording needs a secure connection (https://). This works once deployed to Vercel, or when opened on this machine as http://localhost. Use Upload instead."
          : "Recording isn't supported in this browser. Use Upload instead.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickRecorderMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const finalMimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMimeType });
        const fileName = `bsc-comp-session-recording.${extensionForMimeType(finalMimeType)}`;
        const result: AudioSelection = {
          blob,
          fileName,
          source: "recorded",
          durationSeconds: seconds,
        };
        setSelection(result);
        onSelect(result);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError") {
        setMicError(
          "Microphone permission was denied. Allow microphone access for this site in your browser settings, then try again.",
        );
      } else if (name === "NotFoundError") {
        setMicError("No microphone was found on this device. Use Upload instead.");
      } else {
        setMicError("Couldn't access the microphone. Use Upload instead, or try again.");
      }
    }
  }, [onSelect, seconds]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    stopTimer();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const result: AudioSelection = {
      blob: file,
      fileName: file.name,
      source: "uploaded",
      durationSeconds: null,
    };
    setSelection(result);
    onSelect(result);
    e.target.value = "";
  };

  const clearSelection = () => {
    setSelection(null);
    onSelect(null);
  };

  const isLarge = selection ? selection.blob.size > LARGE_FILE_WARNING_BYTES : false;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-brand-green font-oswald font-medium uppercase tracking-wide">
        Get consent before recording.
      </p>

      <div className="flex gap-4">
        {!isRecording ? (
          <Button
            type="button"
            onClick={startRecording}
            disabled={disabled}
            className="flex-1 flex items-center justify-center gap-3"
          >
            <span className="w-3 h-3 rounded-full bg-black inline-block" />
            Record
          </Button>
        ) : (
          <Button
            type="button"
            variant="danger"
            onClick={stopRecording}
            className="flex-1 flex items-center justify-center gap-3"
          >
            <span className="w-3 h-3 rounded-full bg-white inline-block animate-pulse-rec" />
            Stop &mdash; {formatDuration(seconds)}
          </Button>
        )}

        <label className={disabled ? "flex-1" : "flex-1 cursor-pointer"}>
          <input
            type="file"
            accept="audio/*,.m4a,.mp3,.wav"
            className="sr-only"
            onChange={handleFileChange}
            disabled={disabled || isRecording}
          />
          <span
            className={`font-oswald font-semibold uppercase tracking-wide rounded-lg px-6 py-4 text-base min-h-14 flex items-center justify-center border-2 border-brand-green text-brand-green transition-transform ${
              disabled || isRecording
                ? "opacity-40 cursor-not-allowed"
                : "hover:bg-brand-green/10 active:scale-[0.98]"
            }`}
          >
            Upload
          </span>
        </label>
      </div>

      {micError && <p className="text-red-500 text-sm">{micError}</p>}

      {selection && (
        <div className="rounded-lg border border-white/15 bg-white/5 p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate font-medium">{selection.fileName}</p>
            <p className="text-sm text-white/60">
              {formatFileSize(selection.blob.size)}
              {selection.durationSeconds != null && ` · ${formatDuration(selection.durationSeconds)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={clearSelection}
            disabled={disabled}
            className="text-sm text-white/60 hover:text-white shrink-0 disabled:opacity-40"
          >
            Remove
          </button>
        </div>
      )}

      {isLarge && (
        <p className="text-amber-400 text-sm">
          This file is large and may fail to upload or time out. Consider compressing it (mono, 64&ndash;128kbps
          MP3/M4A) or trimming the recording before processing.
        </p>
      )}
    </div>
  );
}
