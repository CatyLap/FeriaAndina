# API de productos · Feria Andina

## GET /productos

Devuelve el catálogo de una cooperativa, de a **20 productos por página**, ordenados por `id`.

### Parámetros (query string)

| Parámetro | Obligatorio | Tipo | Descripción |
|---|---|---|---|
| `cooperativaId` | Sí | Entero positivo | Cooperativa de la que se listan los productos |
| `pagina` | No (por defecto `1`) | Entero positivo | Número de página; empieza en 1 |

Ejemplo: `GET /productos?cooperativaId=1&pagina=2`

### Respuesta `200 OK`

```json
{
  "pagina": 2,
  "productos": [
    { "id": 21, "nombre": "Dulce de cayote", "precio": 3500, "stock": 20 },
    { "id": 22, "nombre": "Quinoa orgánica", "precio": 4200, "stock": 15 }
  ]
}
```

- Solo se envían las columnas que usa el front (`nombre`, `precio` y `stock`), más `id` para usarlo como `key` en React.
- `precio` es un número (en la base es `NUMERIC(12,2)`).
- Si la cooperativa no tiene productos o la página está vacía, `productos` es `[]` (no es un error).

### Errores

Todos responden `{ "error": "mensaje" }`.

| HTTP | Cuándo | Mensaje |
|---|---|---|
| `400` | Falta `cooperativaId` | `El parámetro cooperativaId es obligatorio` |
| `400` | `cooperativaId` no es un entero positivo (`abc`, `0`, `-1`, `1.5`) | `cooperativaId debe ser un entero positivo` |
| `400` | `pagina` no es un entero positivo | `pagina debe ser un entero positivo (empieza en 1)` |
| `500` | Error inesperado (por ejemplo, la base no responde) | `Error interno del servidor` (sin detalles internos) |

### Implementación

- Ruta: `api/src/rutas/productos.rutas.ts`
- Validación: `api/src/validaciones/productos.validaciones.ts`
- SQL (consulta parametrizada con `$1`, `$2`, `$3`): `api/src/servicios/productos.servicio.ts`
- Tests: `api/tests/productos.test.ts` (Supertest, con el servicio mockeado)
