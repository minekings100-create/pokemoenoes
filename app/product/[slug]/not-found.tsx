import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold">Product niet gevonden</h1>
      <p className="text-muted-foreground">
        Deze productpagina bestaat niet (meer). Misschien is &apos;m uit het
        assortiment gehaald of heb je een verouderde link.
      </p>
      <Button render={<Link href="/shop" />}>Terug naar de shop</Button>
    </div>
  );
}
