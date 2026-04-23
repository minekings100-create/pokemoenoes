type Entry = {
  id: number;
  created_at: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
};

export function AuditList({ entries }: { entries: Entry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">Nog geen activiteit.</p>;
  }
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {entries.map((e) => (
        <li
          key={e.id}
          className="flex items-center justify-between gap-4 p-3 text-sm"
        >
          <div>
            <span className="font-medium">{e.actor_email ?? "—"}</span>{" "}
            <span className="text-muted-foreground">{e.action}</span>{" "}
            <span>
              {e.entity_type}
              {e.entity_id ? ` ${e.entity_id.slice(0, 8)}…` : ""}
            </span>
          </div>
          <time className="shrink-0 text-xs text-muted-foreground">
            {new Date(e.created_at).toLocaleString("nl-NL")}
          </time>
        </li>
      ))}
    </ul>
  );
}
