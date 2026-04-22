const COLOR: Record<string, string> = {
  NM: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  LP: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400",
  MP: "bg-orange-500/15 text-orange-700 dark:text-orange-400",
  HP: "bg-red-500/15 text-red-700 dark:text-red-400",
};

export function ConditionBadge({ condition }: { condition: string }) {
  const cls = COLOR[condition] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {condition}
    </span>
  );
}
