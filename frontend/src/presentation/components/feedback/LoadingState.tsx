import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = "Memuat data..." }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white p-8 text-sm text-slate-600"
    >
      <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
      <span>{label}</span>
    </div>
  );
}
