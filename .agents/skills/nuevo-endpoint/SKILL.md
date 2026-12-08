---
name: nuevo-endpoint
description: Crea un endpoint de la API de Feria Andina siguiendo el contrato de docs/ y el estilo de las rutas existentes. Usar cuando hay que agregar una ruta en api/src/rutas/.
---
# Nuevo endpoint

Rol: Actuá como dev backend con experiencia en Express, PostgreSQL y TypeScript.
Objetivo: Creá el endpoint <MÉTODO> /api/<ruta>, que <qué hace>, para el rol <cooperativa o comprador>.
Contexto: El AGENTS.md, el contrato del recurso en docs/ (para pedidos, `docs/api-pedidos.md`) y este ejemplo de una ruta ya hecha. Seguí su estilo. Está tomado de `api/src/rutas/productos.ts` de la API del proyecto integrador Feria Andina (repo FeriaAndina-Integrador, M6):

```ts
// GET /api/productos/:id
productosRouter.get('/:id', async (req, res) => {
  const id = idDeRuta(req.params.id, 'Producto');
  const { rows } = await pool.query<FilaProducto>(
    `SELECT ${COLUMNAS} FROM productos WHERE id = $1 AND activo`, [id]);
  const fila = rows[0];
  if (!fila) throw new ErrorHttp(404, 'Producto no encontrado');
  res.json(aProducto(fila));
});
```

Restricciones: SQL parametrizado ($1, $2); errores siempre { "error": "..." }; si el recurso no es de su cooperativa, 404; sin `any`. Ubicá cada parte según la estructura de `docs/api-pedidos.md`: la ruta en `src/rutas/`, la validación en `src/validaciones/`, la lógica y el SQL en `src/servicios/`, y el test en `tests/`.
Formato: Primero la lista de archivos que vas a tocar; después la ruta y su test, en bloques separados.

## Ejemplo de uso en Feria Andina

Objetivo: Creá el endpoint `GET /api/pedidos/:id`, que devuelve un pedido con sus items y su total, para el rol comprador (el dueño del pedido) o cooperativa (la del pedido).
