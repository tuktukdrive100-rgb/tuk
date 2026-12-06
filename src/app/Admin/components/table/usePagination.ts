"use client";

import { useEffect, useMemo, useState } from "react";

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

/**
 * Client-side pagination over an already-filtered/sorted list.
 * `startIndex` is the zero-based index of the first item on the current page,
 * useful for rendering a running row number (`startIndex + i + 1`).
 */
export function usePagination<T>(items: T[], initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Keep the current page valid when the list shrinks (filtering, deletes, etc.)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const pageItems = useMemo(
    () => items.slice(startIndex, startIndex + pageSize),
    [items, startIndex, pageSize]
  );

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  return {
    page: currentPage,
    setPage,
    pageSize,
    setPageSize: changePageSize,
    totalItems,
    totalPages,
    startIndex,
    pageItems,
  };
}

export type PaginationState<T> = ReturnType<typeof usePagination<T>>;
