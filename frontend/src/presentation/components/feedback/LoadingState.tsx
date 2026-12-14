import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = "Memuat data..." }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2.5 rounded-xl border border-[#d9dedb] bg-white p-8 text-sm font-medium text-[#365342]"
    >
      <Loader2 className="h-4 w-4 animate-spin text-[#107333]" />
      <span>{label}</span>
    </div>
  );
}
