import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getChaseCardsForProduct,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/catalog/fetchers";
import { AddToCartStub } from "@/components/catalog/add-to-cart-stub";
import { ChaseCardsSection } from "@/components/catalog/chase-cards-section";
import { ImageGallery } from "@/components/catalog/image-gallery";
import { RelatedProducts } from "@/components/catalog/related-products";
import { StockIndicator } from "@/components/catalog/stock-indicator";
import { VariantSelector } from "@/components/catalog/variant-selector";
import { formatCents } from "@/lib/format/currency";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Niet gevonden" };
  const firstImage = product.images[0]?.url;
  return {
    title: product.name,
    description: product.description ?? undefined,
    openGraph: {
      title: product.name,
      description: product.description ?? undefined,
      images: firstImage ? [firstImage] : undefined,
    },
  };
}

const LANG_LABEL: Record<string, string> = {
  nl: "Nederlands",
  en: "Engels",
  jp: "Japans",
  de: "Duits",
};

const TYPE_LABEL: Record<string, string> = {
  sealed: "Sealed",
  single: "Single",
  accessory: "Accessory",
};

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, chaseCards] = await Promise.all([
    getRelatedProducts(product, 4),
    product.type === "sealed"
      ? getChaseCardsForProduct(product.id)
      : Promise.resolve([]),
  ]);

  // When there is a single "none" variant (sealed), render price + stock +
  // CTA inline instead of the variant-selector chrome.
  const soleNoneVariant =
    product.variants.length === 1 && product.variants[0]?.variant_type === "none"
      ? product.variants[0]
      : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      <nav className="mb-4 text-xs text-muted-foreground">
        <Link href="/shop" className="hover:text-foreground">
          Shop
        </Link>
        {product.set ? (
          <>
            {" / "}
            <Link
              href={`/shop?set=${product.set.slug}`}
              className="hover:text-foreground"
            >
              {product.set.name}
            </Link>
          </>
        ) : null}
        {" / "}
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <ImageGallery images={product.images} />

        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium uppercase">
              {TYPE_LABEL[product.type] ?? product.type}
            </span>
            {product.is_preorder ? (
              <span className="rounded-md bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                Pre-order
              </span>
            ) : null}
            <span className="rounded-md border bg-background/80 px-2 py-0.5 text-xs font-semibold">
              {LANG_LABEL[product.language] ?? product.language}
            </span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            {product.name}
          </h1>

          {product.set ? (
            <Link
              href={`/shop?set=${product.set.slug}`}
              className="mt-2 inline-block text-sm text-muted-foreground hover:text-foreground"
            >
              Set: {product.set.name}
            </Link>
          ) : null}

          {product.description ? (
            <p className="mt-5 text-base text-muted-foreground">
              {product.description}
            </p>
          ) : null}

          <div className="mt-8">
            {soleNoneVariant ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-bold tracking-tight text-foreground">
                    {formatCents(soleNoneVariant.price_cents)}
                  </span>
                  {soleNoneVariant.compare_at_price_cents != null &&
                  soleNoneVariant.compare_at_price_cents >
                    soleNoneVariant.price_cents ? (
                    <>
                      <span className="text-base text-muted-foreground line-through">
                        {formatCents(soleNoneVariant.compare_at_price_cents)}
                      </span>
                      <span className="rounded bg-primary/20 px-1.5 py-0.5 text-xs font-semibold text-primary">
                        −
                        {Math.round(
                          ((soleNoneVariant.compare_at_price_cents -
                            soleNoneVariant.price_cents) /
                            soleNoneVariant.compare_at_price_cents) *
                            100,
                        )}
                        %
                      </span>
                    </>
                  ) : null}
                </div>
                <StockIndicator
                  stock={soleNoneVariant.stock}
                  isPreorder={product.is_preorder}
                />
                <AddToCartStub stock={soleNoneVariant.stock} />
              </div>
            ) : (
              <VariantSelector variants={product.variants} />
            )}
          </div>

          {/* Chase cards live inline under the CTA for sealed products;
              compact layout fits the narrow right column. */}
          <ChaseCardsSection cards={chaseCards} />
        </div>
      </div>

      <RelatedProducts products={related} />
    </div>
  );
}
