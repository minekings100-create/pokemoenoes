export function GradeBadge({
  company,
  grade,
}: {
  company: string | null;
  grade: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-semibold text-primary">
      {company ? <span className="opacity-80">{company}</span> : null}
      <span>{grade}</span>
    </span>
  );
}
