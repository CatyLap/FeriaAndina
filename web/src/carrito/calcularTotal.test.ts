import { describe, it, expect } from "vitest";
import { calcularTotal } from "./calcularTotal";

describe("calcularTotal", () => {
  it("devuelve 0 para un carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("aplica el descuento y redondea a 2 decimales", () => {
    // 10.99 * 3 = 32.97; con 10 % de descuento = 29.673 → 29.67
    expect(calcularTotal([{ precio: 10.99, cantidad: 3, descuento: 0.1 }])).toBe(29.67);
  });

  describe("cantidad", () => {
    it("lanza un error si la cantidad es negativa", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: -1 }])).toThrow("Cantidad inválida");
    });

    it("lanza un error si la cantidad es 0", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: 0 }])).toThrow("Cantidad inválida");
    });

    it("lanza un error si la cantidad no es entera", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: 1.5 }])).toThrow("Cantidad inválida");
    });

    it("lanza un error si la cantidad es NaN", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: NaN }])).toThrow("Cantidad inválida");
    });
  });

  describe("precio", () => {
    it("acepta precio 0", () => {
      expect(calcularTotal([{ precio: 0, cantidad: 2 }])).toBe(0);
    });

    it("lanza un error si el precio es negativo", () => {
      expect(() => calcularTotal([{ precio: -100, cantidad: 1 }])).toThrow("Precio inválido");
    });

    it("lanza un error si el precio es NaN", () => {
      expect(() => calcularTotal([{ precio: NaN, cantidad: 1 }])).toThrow("Precio inválido");
    });

    it("lanza un error si el precio es Infinity", () => {
      expect(() => calcularTotal([{ precio: Infinity, cantidad: 1 }])).toThrow("Precio inválido");
    });
  });

  describe("descuento", () => {
    it("acepta los límites 0 y 1", () => {
      expect(calcularTotal([{ precio: 100, cantidad: 1, descuento: 0 }])).toBe(100);
      expect(calcularTotal([{ precio: 100, cantidad: 1, descuento: 1 }])).toBe(0);
    });

    it("lanza un error si el descuento es mayor que 1", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: 1, descuento: 1.5 }])).toThrow(
        "Descuento inválido",
      );
    });

    it("lanza un error si el descuento es negativo", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: 1, descuento: -0.5 }])).toThrow(
        "Descuento inválido",
      );
    });

    it("lanza un error si el descuento es NaN", () => {
      expect(() => calcularTotal([{ precio: 100, cantidad: 1, descuento: NaN }])).toThrow(
        "Descuento inválido",
      );
    });
  });
});
