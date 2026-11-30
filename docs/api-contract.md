# Contrato de API — Feria Andina (MVP)

API REST JSON bajo el prefijo `/api/v1`. Los IDs se representan como cadenas para evitar pérdida de precisión con `BIGINT`; fechas y horas usan ISO 8601 en UTC. Los importes se representan como cadenas decimales con dos posiciones y se expresan en ARS.

## Convenciones

- Los endpoints protegidos usan `Authorization: Bearer <token>`.
- El token identifica `userId`, `role` y, para una cooperativa, `cooperativeId`. El servidor determina el comprador y la cooperativa desde el token; no acepta esos IDs como sustituto de autorización.
- El email se normaliza quitando espacios y convirtiéndolo a minúsculas.
- Los productos inactivos no aparecen en el catálogo. Eliminarlos significa desactivarlos para preservar el historial.
- Cada pedido pertenece a una cooperativa. Si el carrito contiene productos de varias, el cliente crea un pedido por cooperativa.
- La confirmación del pedido valida precios y stock actuales en el servidor; el cliente solo envía producto y cantidad.
- Las ventas del panel consideran pedidos entregados y se agrupan por fecha de entrega, según el mes en `America/Argentina/Jujuy`.
- Los registros de cooperativas y sus usuarios se provisionan fuera de esta API en el MVP. El registro público crea únicamente compradores.

## Endpoints

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| `POST` | `/auth/register` | Público | Registrar comprador |
| `POST` | `/auth/login` | Público | Iniciar sesión |
| `GET` | `/auth/me` | Autenticado | Obtener identidad propia |
| `GET` | `/cooperatives` | Público | Listar cooperativas activas |
| `GET` | `/cooperatives/{cooperativeId}/products` | Público | Ver catálogo activo de una cooperativa |
| `GET` | `/products` | Cooperativa | Listar productos propios, incluidos inactivos |
| `POST` | `/products` | Cooperativa | Crear producto |
| `GET` | `/products/{productId}` | Cooperativa propietaria | Obtener producto propio |
| `PATCH` | `/products/{productId}` | Cooperativa propietaria | Editar producto propio |
| `DELETE` | `/products/{productId}` | Cooperativa propietaria | Desactivar producto |
| `POST` | `/orders` | Comprador | Confirmar un pedido |
| `GET` | `/orders` | Autenticado | Listar pedidos propios o recibidos por la cooperativa |
| `GET` | `/orders/{orderId}` | Comprador dueño o cooperativa del pedido | Ver pedido |
| `PATCH` | `/orders/{orderId}/status` | Cooperativa del pedido | Avanzar estado |
| `GET` | `/cooperatives/me/sales/products` | Cooperativa | Ventas entregadas agrupadas por producto |
| `GET` | `/cooperatives/me/sales/months` | Cooperativa | Ventas entregadas agrupadas por mes |

### `POST /auth/register`

Body:

```json
{
  "name": "Ana Pérez",
  "email": "ana@example.com",
  "password": "contraseña elegida por la persona"
}
```

`201 Created`:

```json
{
  "user": {
    "id": "42",
    "name": "Ana Pérez",
    "email": "ana@example.com",
    "role": "buyer"
  }
}
```

Errores: `409 EMAIL_ALREADY_REGISTERED`, `422 VALIDATION_ERROR`.

### `POST /auth/login`

Body:

```json
{
  "email": "ana@example.com",
  "password": "contraseña"
}
```

`200 OK`:

```json
{
  "accessToken": "<JWT>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": "42",
    "name": "Ana Pérez",
    "role": "buyer",
    "cooperativeId": null
  }
}
```

Errores: `401 INVALID_CREDENTIALS`, `422 VALIDATION_ERROR`.

### `GET /auth/me`

`200 OK` devuelve `{"id":"42","name":"Ana Pérez","email":"ana@example.com","role":"buyer","cooperativeId":null}`. Errores: `401 UNAUTHENTICATED`.

### Cooperativas y catálogo

`GET /cooperatives` responde `200 OK` con `{"items":[{"id":"7","name":"Cooperativa Andina","location":"Tilcara"}]}`.

`GET /cooperatives/{cooperativeId}/products` responde `200 OK` con una lista de productos activos:

```json
{
  "items": [
    {
      "id": "101",
      "cooperativeId": "7",
      "name": "Bufanda de lana",
      "description": "Tejida a mano",
      "price": "12500.00",
      "stock": 4
    }
  ]
}
```

Errores: `404 COOPERATIVE_NOT_FOUND`.

### Productos de la cooperativa

Todos los cuerpos de producto admiten `name` (requerido al crear), `description`, `price` y `stock`. `price` debe ser decimal no negativo y `stock` entero no negativo. La cooperativa se toma del token, nunca del body.

`GET /products` responde `200 OK` con `{"items":[...]}` incluyendo el campo `isActive`. `GET /products/{productId}` responde `200 OK` con el producto. Ambos errores: `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 PRODUCT_NOT_FOUND`.

`POST /products` body:

```json
{
  "name": "Bufanda de lana",
  "description": "Tejida a mano",
  "price": "12500.00",
  "stock": 8
}
```

Responde `201 Created` con el producto creado, su `id`, `cooperativeId`, `isActive: true` y `createdAt`/`updatedAt`.

`PATCH /products/{productId}` recibe uno o más campos editables (`name`, `description`, `price`, `stock`); no admite `id`, `cooperativeId` ni `isActive`. Responde `200 OK` con el producto actualizado.

`DELETE /products/{productId}` desactiva el producto y responde `204 No Content`. No elimina pedidos ni líneas históricas.

Errores para estas operaciones: `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 PRODUCT_NOT_FOUND`, `422 VALIDATION_ERROR`.

### Pedidos

`POST /orders` body:

```json
{
  "cooperativeId": "7",
  "items": [
    { "productId": "101", "quantity": 2 },
    { "productId": "102", "quantity": 1 }
  ]
}
```

Responde `201 Created` con el pedido confirmado, inicialmente `received`. El servidor verifica que la cooperativa exista, que cada producto esté activo y pertenezca a esa cooperativa, y que haya stock suficiente. Guarda el nombre y el precio vigentes en cada línea y descuenta stock en una única transacción.

```json
{
  "id": "9001",
  "cooperativeId": "7",
  "status": "received",
  "createdAt": "2026-11-27T22:00:00Z",
  "items": [
    {
      "productId": "101",
      "productName": "Bufanda de lana",
      "unitPrice": "12500.00",
      "quantity": 2,
      "lineTotal": "25000.00"
    }
  ],
  "total": "25000.00"
}
```

`GET /orders` devuelve `{"items":[...]}`. Compradores ven solo los pedidos propios; cooperativas, solo los dirigidos a ellas. Acepta el filtro opcional `?status=received|prepared|delivered`.

`GET /orders/{orderId}` devuelve el mismo recurso con sus líneas; el acceso se limita al comprador propietario o a la cooperativa destinataria.

Errores de creación: `401 UNAUTHENTICATED`, `404 COOPERATIVE_NOT_FOUND` o `PRODUCT_NOT_FOUND`, `409 INSUFFICIENT_STOCK` o `PRODUCT_UNAVAILABLE`, `422 VALIDATION_ERROR`. Los fallos no crean parcialmente un pedido ni descuentan stock.

`PATCH /orders/{orderId}/status` body:

```json
{ "status": "prepared" }
```

Responde `200 OK` con el pedido actualizado. Solo se permiten las transiciones `received` → `prepared` → `delivered`; al entregar, se establece `deliveredAt`. Errores: `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 ORDER_NOT_FOUND`, `409 INVALID_STATUS_TRANSITION`, `422 VALIDATION_ERROR`.

### Panel de ventas

Ambos endpoints aceptan `from` y `to` opcionales como meses `YYYY-MM`, inclusivos. Si se omiten, se usa todo el historial. `from` posterior a `to` responde `422 VALIDATION_ERROR`.

`GET /cooperatives/me/sales/products?from=2026-01&to=2026-12` responde `200 OK`:

```json
{
  "items": [
    {
      "productId": "101",
      "productName": "Bufanda de lana",
      "quantitySold": 12,
      "revenue": "150000.00"
    }
  ]
}
```

`GET /cooperatives/me/sales/months?from=2026-01&to=2026-12` responde `200 OK`:

```json
{
  "items": [
    { "month": "2026-11", "quantitySold": 12, "revenue": "150000.00" }
  ]
}
```

Los importes suman `unitPrice * quantity` de líneas de pedidos entregados. Errores: `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`.

## Formato de errores

Todos los errores usan el mismo formato:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "No hay stock suficiente para uno o más productos.",
    "details": [
      { "productId": "101", "available": 1, "requested": 2 }
    ]
  }
}
```

| HTTP | Código típico | Uso |
|---|---|---|
| `400` | `BAD_REQUEST` | JSON mal formado o parámetros inválidos en formato |
| `401` | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | Token faltante/inválido o credenciales incorrectas |
| `403` | `FORBIDDEN` | Rol incorrecto o recurso de otra cooperativa/persona |
| `404` | `*_NOT_FOUND` | Recurso inexistente |
| `409` | `EMAIL_ALREADY_REGISTERED`, `INSUFFICIENT_STOCK`, `PRODUCT_UNAVAILABLE`, `INVALID_STATUS_TRANSITION` | Conflicto con el estado actual |
| `422` | `VALIDATION_ERROR` | Campos faltantes o que no cumplen las reglas |
| `500` | `INTERNAL_ERROR` | Error inesperado; no expone detalles internos |
