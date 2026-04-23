import type { ComponentType } from "react";

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: ComponentType<{ className?: string }>;
  tone?: "default" | "warn";
}) {
  return (
    <div
      className={`rounded-xl border bg-card p-4 ${
        tone === "warn" ? "border-orange-500/30" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <Icon
          className={`size-4 ${
            tone === "warn" ? "text-orange-500" : "text-primary"
          }`}
        />
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      {sublabel ? (
        <p className="mt-1 text-xs text-muted-foreground">{sublabel}</p>
      ) : null}
    </div>
  );
}
