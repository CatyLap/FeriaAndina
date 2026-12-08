import { pool } from '../db.js';

export const PRODUCTOS_POR_PAGINA = 20;

// Lo que recibe el front: solo lo que muestra el catálogo (más el id, para la key de React).
export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

// Fila tal como la devuelve pg: NUMERIC llega como texto para no perder precisión.
interface FilaProducto {
  id: number;
  nombre: string;
  precio: string;
  stock: number;
}

export async function listarProductosPorCooperativa(
  cooperativaId: number,
  pagina: number,
): Promise<ProductoCatalogo[]> {
  const desplazamiento = (pagina - 1) * PRODUCTOS_POR_PAGINA;

  const resultado = await pool.query<FilaProducto>(
    `SELECT id, nombre, precio, stock
       FROM productos
       WHERE cooperativa_id = $1
      ORDER BY id
      LIMIT $2 OFFSET $3`,
    [cooperativaId, PRODUCTOS_POR_PAGINA, desplazamiento],
  );

  return resultado.rows.map((fila) => ({
    id: fila.id,
    nombre: fila.nombre,
    precio: Number(fila.precio),
    stock: fila.stock,
  }));
}
