import Link from "next/link";

export function Pagination({
  currentPage,
  totalPages,
  baseQuery,
}: {
  currentPage: number;
  totalPages: number;
  baseQuery: URLSearchParams;
}) {
  if (totalPages <= 1) return null;

  function href(page: number) {
    const next = new URLSearchParams(baseQuery);
    if (page === 1) next.delete("page");
    else next.set("page", String(page));
    const qs = next.toString();
    return `/shop${qs ? `?${qs}` : ""}`;
  }

  const pages: number[] = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav aria-label="Paginatie" className="mt-10 flex items-center justify-center gap-1">
      {currentPage > 1 ? (
        <Link
          href={href(currentPage - 1)}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
        >
          ← Vorige
        </Link>
      ) : null}
      {pages.map((p) => (
        <Link
          key={p}
          href={href(p)}
          className={`min-w-[36px] rounded-md border px-3 py-1.5 text-center text-sm ${
            p === currentPage
              ? "border-primary bg-primary/10 text-primary"
              : "hover:bg-muted"
          }`}
          aria-current={p === currentPage ? "page" : undefined}
        >
          {p}
        </Link>
      ))}
      {currentPage < totalPages ? (
        <Link
          href={href(currentPage + 1)}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
        >
          Volgende →
        </Link>
      ) : null}
    </nav>
  );
}
