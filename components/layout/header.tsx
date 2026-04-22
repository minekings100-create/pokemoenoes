import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { SearchInput } from "@/components/catalog/search-input";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderVideoBackground } from "./header-video-background";

export function Header() {
  return (
    <header className="sticky top-0 z-40 overflow-hidden border-b bg-background/80 backdrop-blur">
      <HeaderVideoBackground />
      <div className="relative mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <BrandMark />
          </Link>
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-muted-foreground">
            <Link href="/shop" className="hover:text-foreground">Shop</Link>
            <Link href="/shop?type=sealed" className="hover:text-foreground">Sealed</Link>
            <Link href="/shop?type=single" className="hover:text-foreground">Singles</Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <SearchInput />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
