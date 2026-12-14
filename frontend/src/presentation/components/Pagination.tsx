import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({ page, totalPages, total, limit, onPageChange, disabled = false }: PaginationProps) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  const buttonClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8dc] bg-white px-4 py-3"
    >
      <p className="text-sm text-[#53675a]">
        Menampilkan <span className="font-semibold tabular-nums text-[#173b2a]">{from}–{to}</span> dari{" "}
        <span className="font-semibold tabular-nums text-[#173b2a]">{total}</span> data · Halaman{" "}
        <span className="tabular-nums">{totalPages === 0 ? 0 : page}</span> dari{" "}
        <span className="tabular-nums">{totalPages}</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Halaman sebelumnya"
          className={`${buttonClass} border-[#bdcfc0] bg-white text-[#365342] hover:bg-[#e9f8df]`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            disabled={disabled || item === page}
            aria-current={item === page ? "page" : undefined}
            className={`${buttonClass} ${
              item === page
                ? "border-[#138a45] bg-[#138a45] text-white disabled:opacity-100"
                : "border-[#bdcfc0] bg-white text-[#365342] hover:bg-[#e9f8df]"
            }`}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          aria-label="Halaman berikutnya"
          className={`${buttonClass} border-[#bdcfc0] bg-white text-[#365342] hover:bg-[#e9f8df]`}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
