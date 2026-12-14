"use client";

import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { MIN_ALASAN_LENGTH } from "@/domain/klaim/KlaimContracts";

interface ReasonModalProps {
  title: string;
  description: string;
  confirmLabel: string;
  isLoading?: boolean;
  onCancel: () => void;
  onConfirm: (alasan: string) => void;
}

export function ReasonModal({ title, description, confirmLabel, isLoading = false, onCancel, onConfirm }: ReasonModalProps) {
  const [alasan, setAlasan] = useState("");
  const [touched, setTouched] = useState(false);
  const tooShort = alasan.trim().length < MIN_ALASAN_LENGTH;

  if (typeof document === "undefined") return null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!tooShort) onConfirm(alasan.trim());
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex h-dvh w-screen items-start justify-center overflow-y-auto overscroll-contain bg-[#102619]/45 p-4 sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onCancel();
      }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reason-title"
        className="my-auto w-full max-w-md shrink-0 rounded-2xl border border-[#dce8dc] bg-white p-6 shadow-2xl"
      >
        <h2 id="reason-title" className="text-lg font-bold text-[#173b2a]">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-[#53675a]">{description}</p>
        <label className="mt-4 block text-sm font-semibold text-[#243c2d]">
          Alasan <span className="font-normal text-[#617164]">(wajib, minimal {MIN_ALASAN_LENGTH} karakter)</span>
          <textarea
            autoFocus
            value={alasan}
            onChange={(event) => setAlasan(event.target.value)}
            onBlur={() => setTouched(true)}
            rows={4}
            maxLength={1000}
            aria-invalid={touched && tooShort}
            aria-describedby="reason-hint"
            className="batch-input"
          />
        </label>
        <p id="reason-hint" className={`mt-1 text-xs ${touched && tooShort ? "font-semibold text-rose-700" : "text-[#617164]"}`}>
          {touched && tooShort
            ? `Alasan minimal ${MIN_ALASAN_LENGTH} karakter (saat ini ${alasan.trim().length}).`
            : `${alasan.trim().length} karakter`}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="rounded-lg border border-[#bdcfc0] bg-white px-4 py-2.5 text-sm font-semibold text-[#365342] hover:bg-[#f3f8f1] disabled:opacity-60"
          >
            Kembali
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
