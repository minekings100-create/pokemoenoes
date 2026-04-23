import { LoginForm } from "./login-form";

export const metadata = { title: "Admin login" };

type Props = {
  searchParams: Promise<{ next?: string; reason?: string; bootstrapped?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { next, reason, bootstrapped } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Admin inloggen</h1>
        <p className="mb-6 text-sm text-muted-foreground">Pokemoenoes beheer</p>

        {bootstrapped ? (
          <p className="mb-4 rounded-md bg-emerald-500/10 p-2 text-xs text-emerald-700 dark:text-emerald-400">
            Owner-account aangemaakt. Log hieronder in met de credentials die je net hebt gekozen.
          </p>
        ) : null}

        {reason === "unauthorized" ? (
          <p role="alert" className="mb-4 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
            Je sessie is verlopen of het account is gedeactiveerd. Log opnieuw in.
          </p>
        ) : null}

        {reason === "forbidden" ? (
          <p role="alert" className="mb-4 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
            Geen toegang — deze pagina is alleen voor owners.
          </p>
        ) : null}

        <LoginForm next={next} />
      </div>
    </main>
  );
}
