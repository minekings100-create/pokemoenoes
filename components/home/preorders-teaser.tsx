export function PreordersTeaser() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Pre-orders</h2>
        <span className="text-sm text-muted-foreground">Binnenkort — reserveer je exemplaar</span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex aspect-[3/4] flex-col justify-between rounded-xl border border-dashed bg-card/30 p-4 text-sm text-muted-foreground"
          >
            <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs">Pre-order #{i}</span>
            <div>
              <div className="font-semibold text-foreground/60">Binnenkort</div>
              <div className="mt-1 text-xs">Pre-order opent binnenkort</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
