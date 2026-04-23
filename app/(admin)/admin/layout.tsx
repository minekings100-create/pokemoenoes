/**
 * Admin-wide font override. The shop uses Orbitron (brand/display); the
 * admin is utility-first and needs a neutral readable system font for
 * long forms, tables and numbers. We override --font-sans locally so
 * every descendant utility that uses `font-sans` resolves to the system
 * stack — no extra font download.
 */
export default function AdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="font-sans"
      style={
        {
          "--font-sans":
            'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
