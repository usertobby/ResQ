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
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  info: "border-sky-200 bg-sky-50 text-sky-800",
};

export function AlertBanner({ message, code, details, variant = "error" }: AlertBannerProps) {
  return (
    <div role="alert" className={`rounded-lg border p-4 text-sm ${VARIANT_STYLES[variant]}`}>
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-1">
          <p className="font-medium">
            {message}
            {code ? <span className="ml-2 font-mono text-xs opacity-75">[{code}]</span> : null}
          </p>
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
