import { Package, ShieldCheck, Truck, Undo2 } from "lucide-react";

const ITEMS = [
  { icon: Truck, text: "Snelle verzending vanaf NL" },
  { icon: Package, text: "Kaarten direct uit eigen voorraad" },
  { icon: ShieldCheck, text: "Veilig betalen met iDEAL" },
  { icon: Undo2, text: "14 dagen retourrecht" },
];

export function UspStrip() {
  return (
    <section className="border-y bg-card/40">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-6 px-4 py-6 md:grid-cols-4 md:px-6">
        {ITEMS.map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-center gap-3 text-sm text-foreground">
            <Icon className="h-5 w-5 shrink-0 text-primary" />
            <span>{text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
