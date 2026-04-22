export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-2 px-4 py-8 text-xs text-muted-foreground md:flex-row md:justify-between md:px-6">
        <span>© {year} Pokemoenoes</span>
        <span className="opacity-70">
          Pokémon en de officiële logo&apos;s zijn eigendom van The Pokémon Company.
        </span>
      </div>
    </footer>
  );
}
