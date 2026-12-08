import { afterEach, describe, expect, it, vi } from 'vitest';
import { listarProductosPorCooperativa } from '../src/servicios/productos.servicio.js';

// Fila como la devuelve pg: NUMERIC (precio) llega como texto.
interface FilaPrueba {
  id: number;
  nombre: string;
  precio: string;
  stock: number;
}

// Se reemplaza el pool de db.ts: el servicio corre de verdad, pero sin base real.
const consultaMock = vi.hoisted(() =>
  vi.fn<(sql: string, valores: unknown[]) => Promise<{ rows: FilaPrueba[] }>>(),
);

vi.mock('../src/db.js', () => ({
  pool: { query: consultaMock },
}));

// Un id poco común, para que no aparezca por casualidad en el texto del SQL.
const COOPERATIVA_ID = 987654;

function ultimaConsulta(): { sql: string; valores: unknown[] } {
  const llamada = consultaMock.mock.lastCall;
  if (llamada === undefined) {
    throw new Error('El servicio no llamó a pool.query');
  }
  const [sql, valores] = llamada;
  return { sql, valores };
}

afterEach(() => {
  consultaMock.mockReset();
});

describe('listarProductosPorCooperativa', () => {
  it('manda los valores aparte en el array y no dentro del texto del SQL', async () => {
    consultaMock.mockResolvedValue({ rows: [] });

    await listarProductosPorCooperativa(COOPERATIVA_ID, 1);

    const { sql, valores } = ultimaConsulta();
    expect(valores).toEqual([COOPERATIVA_ID, 20, 0]);
    expect(sql).not.toContain(String(COOPERATIVA_ID));
    expect(sql).toMatch(/cooperativa_id\s*=\s*\$1/);
    expect(sql).toMatch(/LIMIT\s+\$2\s+OFFSET\s+\$3/);
  });

  it('trae solo id, nombre, precio y stock (sin costo_interno ni *)', async () => {
    consultaMock.mockResolvedValue({ rows: [] });

    await listarProductosPorCooperativa(COOPERATIVA_ID, 1);

    const { sql } = ultimaConsulta();
    expect(sql).not.toContain('*');
    expect(sql).not.toContain('costo_interno');

    const columnas = /SELECT\s+([\s\S]+?)\s+FROM/i.exec(sql)?.[1];
    expect(columnas?.split(',').map((columna) => columna.trim())).toEqual([
      'id',
      'nombre',
      'precio',
      'stock',
    ]);
  });

  it('en la página 2 calcula OFFSET 20', async () => {
    consultaMock.mockResolvedValue({ rows: [] });

    await listarProductosPorCooperativa(COOPERATIVA_ID, 2);

    expect(ultimaConsulta().valores).toEqual([COOPERATIVA_ID, 20, 20]);
  });

  it('convierte precio de texto a número', async () => {
    consultaMock.mockResolvedValue({
      rows: [
        { id: 21, nombre: 'Dulce de cayote', precio: '3500.00', stock: 20 },
        { id: 22, nombre: 'Quinoa orgánica', precio: '4200.50', stock: 15 },
      ],
    });

    const productos = await listarProductosPorCooperativa(COOPERATIVA_ID, 1);

    expect(productos).toEqual([
      { id: 21, nombre: 'Dulce de cayote', precio: 3500, stock: 20 },
      { id: 22, nombre: 'Quinoa orgánica', precio: 4200.5, stock: 15 },
    ]);
    for (const producto of productos) {
      expect(typeof producto.precio).toBe('number');
    }
  });
});
