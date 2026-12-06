"use client";

import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { exportToCsv, type ExportColumn } from "./exportCsv";
import { PAGE_SIZE_OPTIONS, type PaginationState } from "./usePagination";

type ExportButtonProps<T> = {
  filename: string;
  columns: ExportColumn<T>[];
  rows: T[];
  label?: string;
};

/** Exports every row passed in (all pages, not just the visible one). */
export function ExportButton<T>({ filename, columns, rows, label = "Export CSV" }: ExportButtonProps<T>) {
  return (
    <button
      type="button"
      onClick={() => exportToCsv(filename, columns, rows)}
      disabled={rows.length === 0}
      className="inline-flex items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Download size={14} />
      {label} ({rows.length})
    </button>
  );
}

/** Row count + export button, placed above a table. */
export function TableToolbar<T>({
  filename,
  columns,
  rows,
  children,
}: ExportButtonProps<T> & { children?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      <ExportButton filename={filename} columns={columns} rows={rows} />
    </div>
  );
}

/** Page size selector and prev/next controls, placed below a table. */
export function TablePagination<T>({ pagination }: { pagination: PaginationState<T> }) {
  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, startIndex } = pagination;
  if (totalItems === 0) return null;

  const from = startIndex + 1;
  const to = Math.min(startIndex + pageSize, totalItems);

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-gray-600">
      <div className="flex items-center gap-2">
        <span>Rows per page</span>
        <select
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          className="rounded border border-gray-300 bg-white px-2 py-1"
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span>
          {from}–{to} of {totalItems}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setPage(page - 1)}
          disabled={page <= 1}
          className="rounded border border-gray-300 bg-white p-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="px-2">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => setPage(page + 1)}
          disabled={page >= totalPages}
          className="rounded border border-gray-300 bg-white p-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
