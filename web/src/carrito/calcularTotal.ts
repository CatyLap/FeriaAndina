export interface ItemCarrito {
  /** Precio unitario: número finito >= 0 (order_items.unit_price). */
  precio: number;
  /** Cantidad: entero > 0 (order_items.quantity). */
  cantidad: number;
  /** Descuento opcional entre 0 y 1 inclusive (por ejemplo, 0.15 = 15 %). */
  descuento?: number;
}

function validarItem(item: ItemCarrito): void {
  if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
    throw new Error("Cantidad inválida");
  }
  if (!Number.isFinite(item.precio) || item.precio < 0) {
    throw new Error("Precio inválido");
  }
  if (
    item.descuento !== undefined &&
    (!Number.isFinite(item.descuento) || item.descuento < 0 || item.descuento > 1)
  ) {
    throw new Error("Descuento inválido");
  }
}

export function calcularTotal(items: ItemCarrito[]): number {
  const total = items.reduce((acumulado, item) => {
    validarItem(item);
    const descuento = item.descuento ?? 0;
    return acumulado + item.precio * item.cantidad * (1 - descuento);
  }, 0);

  return Math.round((total + Number.EPSILON) * 100) / 100;
}
