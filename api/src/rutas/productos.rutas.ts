import { Router } from 'express';
import { listarProductosPorCooperativa } from '../servicios/productos.servicio.js';
import { validarConsultaProductos } from '../validaciones/productos.validaciones.js';

export const rutasProductos = Router();

/**
 * GET /productos?cooperativaId=1&pagina=1
 * Catálogo de una cooperativa, de a 20 productos por página (id, nombre, precio, stock).
 * 400 { error } si los parámetros son inválidos. Ver docs/api-productos.md.
 */
rutasProductos.get('/', async (req, res) => {
  const validacion = validarConsultaProductos(req.query);
  if (!validacion.ok) {
    res.status(400).json({ error: validacion.error });
    return;
  }

  const { cooperativaId, pagina } = validacion.datos;
  // Si la consulta falla, Express 5 pasa el error al manejador de app.ts (500 sin detalles).
  const productos = await listarProductosPorCooperativa(cooperativaId, pagina);
  res.json({ pagina, productos });
});
