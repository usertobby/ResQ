import { AlertCircle } from "lucide-react";
import type { ValidationErrorDetail } from "@/domain/errors/DomainError";

interface AlertBannerProps {
  message: string;
  code?: string;
  details?: ValidationErrorDetail[];
  variant?: "error" | "warning" | "info";
}

const VARIANT_STYLES: Record<NonNullable<AlertBannerProps["variant"]>, string> = {
  error: "border-rose-200 bg-rose-50 text-rose-800",
  warning: "border-[#f3dc99] bg-[#fff6da] text-[#6b4e00]",
  info: "border-[#bbeaca] bg-[#edf7f0] text-[#173b2a]",
};

export function AlertBanner({ message, code, details, variant = "error" }: AlertBannerProps) {
  return (
    <div role="alert" className={`rounded-xl border p-4 text-sm ${VARIANT_STYLES[variant]}`}>
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-1">
          <p className="font-medium">
            {message}
          </p>
          {code ? <p className="font-mono text-xs opacity-75">Kode: {code}</p> : null}
          {details && details.length > 0 ? (
            <ul className="list-disc pl-5 text-xs">
              {details.map((item, idx) => (
                <li key={`${item.field}-${idx}`}>
                  <span className="font-mono font-semibold">{item.field}</span>: {item.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
