import { ThemeToggle } from "@/components/theme-toggle";

export default function Page() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background text-foreground">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <h1 className="text-4xl font-bold text-primary">Pokemoenoes</h1>
    </main>
  );
}
