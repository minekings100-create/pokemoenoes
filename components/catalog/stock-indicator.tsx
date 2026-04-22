export function StockIndicator({
  stock,
  isPreorder,
}: {
  stock: number;
  isPreorder?: boolean;
}) {
  if (isPreorder) {
    return <span className="text-xs font-medium text-primary">Pre-order</span>;
  }
  if (stock === 0) {
    return <span className="text-xs font-medium text-muted-foreground">Uitverkocht</span>;
  }
  if (stock <= 3) {
    return (
      <span className="text-xs font-medium text-orange-500">
        Nog {stock} op voorraad
      </span>
    );
  }
  return <span className="text-xs font-medium text-emerald-500">Op voorraad</span>;
}
