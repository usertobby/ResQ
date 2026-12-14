import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#cbd3ce] bg-[#f7faf8] px-6 py-10 text-center">
      <Inbox className="mb-3 h-8 w-8 text-[#617164]" />
      <p className="text-sm font-semibold text-[#173b2a]">{title}</p>
      {description ? <p className="mt-1 max-w-md text-xs leading-5 text-[#53675a]">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
