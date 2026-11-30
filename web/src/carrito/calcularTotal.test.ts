import { describe, expect, it } from "vitest";
import { calcularTotal } from "./calcularTotal";

describe("calcularTotal", () => {
  it("devuelve 0 para un carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("aplica el descuento al precio según la cantidad", () => {
    expect(calcularTotal([{ precio: 19.99, cantidad: 3, descuento: 0.15 }])).toBe(
      50.97,
    );
  });

  it("lanza un error si la cantidad no es un entero mayor que 0", () => {
    expect(() => calcularTotal([{ precio: 10, cantidad: -1 }])).toThrow(
      "Cantidad inválida",
    );
    expect(() => calcularTotal([{ precio: 10, cantidad: 0 }])).toThrow(
      "Cantidad inválida",
    );
    expect(() => calcularTotal([{ precio: 10, cantidad: 1.5 }])).toThrow(
      "Cantidad inválida",
    );
  });

  it("lanza un error si el precio no es finito o es negativo", () => {
    expect(() => calcularTotal([{ precio: -1, cantidad: 1 }])).toThrow(
      "Precio inválido",
    );
    expect(() =>
      calcularTotal([{ precio: Number.NaN, cantidad: 1 }]),
    ).toThrow("Precio inválido");
    expect(() =>
      calcularTotal([{ precio: Number.POSITIVE_INFINITY, cantidad: 1 }]),
    ).toThrow("Precio inválido");
  });

  it("lanza un error si el descuento está fuera de 0 a 1 o no es finito", () => {
    expect(() =>
      calcularTotal([{ precio: 10, cantidad: 1, descuento: -0.01 }]),
    ).toThrow("Descuento inválido");
    expect(() =>
      calcularTotal([{ precio: 10, cantidad: 1, descuento: 1.01 }]),
    ).toThrow("Descuento inválido");
    expect(() =>
      calcularTotal([{ precio: 10, cantidad: 1, descuento: Number.NaN }]),
    ).toThrow("Descuento inválido");
  });

  it("acepta cantidad, precio y descuentos en sus límites permitidos", () => {
    expect(
      calcularTotal([
        { precio: 0, cantidad: 1, descuento: 0 },
        { precio: 10, cantidad: 1, descuento: 1 },
      ]),
    ).toBe(0);
  });
});
