export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

export function calcularTotal(items: ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      throw new Error("Cantidad inválida");
    }

    if (!Number.isFinite(item.precio) || item.precio < 0) {
      throw new Error("Precio inválido");
    }

    if (
      item.descuento !== undefined &&
      (!Number.isFinite(item.descuento) ||
        item.descuento < 0 ||
        item.descuento > 1)
    ) {
      throw new Error("Descuento inválido");
    }

    total += item.precio * item.cantidad * (1 - (item.descuento ?? 0));
  }

  return Math.round((total + Number.EPSILON) * 100) / 100;
}
