"use client";

import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";

interface ConfirmDialogProps {
  title: string;
  description: string;
  isLoading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({ title, description, isLoading = false, onCancel, onConfirm }: ConfirmDialogProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex h-dvh w-screen items-start justify-center overflow-y-auto overscroll-contain bg-[#102619]/45 p-4 sm:items-center" onMouseDown={(event) => { if (event.target === event.currentTarget && !isLoading) onCancel(); }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md shrink-0 overflow-y-auto rounded-2xl border border-[#dce8dc] bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700"><AlertTriangle className="h-5 w-5" aria-hidden="true" /></span><div><h2 id="confirm-title" className="text-lg font-bold text-[#173b2a]">{title}</h2><p id="confirm-description" className="mt-2 text-sm leading-6 text-[#53675a]">{description}</p></div></div>
        <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onCancel} disabled={isLoading} className="rounded-lg border border-[#bdcfc0] bg-white px-4 py-2.5 text-sm font-semibold text-[#365342] hover:bg-[#f3f8f1] disabled:opacity-60">Batal</button><button type="button" onClick={onConfirm} disabled={isLoading} className="rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 disabled:cursor-wait disabled:opacity-60">{isLoading ? "Menghapus..." : "Hapus"}</button></div>
      </section>
    </div>,
    document.body,
  );
}
