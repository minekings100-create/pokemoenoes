"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

export function SearchInput() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
      }}
      className="relative hidden md:block"
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        placeholder="Zoek kaart of set..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 w-[260px] pl-9"
        aria-label="Zoek"
      />
    </form>
  );
}
