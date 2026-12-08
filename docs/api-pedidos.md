# API de pedidos · Feria Andina (MVP)

## Relaciones

```
cooperativas 1 ──< usuarios      (solo los de rol 'cooperativa')
cooperativas 1 ──< productos
cooperativas 1 ──< pedidos >── 1 usuarios (rol 'comprador')
pedidos      1 ──< lineas_pedido >── 1 productos
```

- Cada producto pertenece a una sola cooperativa.
- Cada pedido pertenece a una sola cooperativa y a un solo comprador.
- Un pedido tiene una o más líneas; cada línea es un producto con su cantidad.
- **El carrito no tiene tabla**: vive en el front (Redux) y no reserva stock.

## `cooperativas`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | PK, identity | Identificador |
| `nombre` | `TEXT` | `NOT NULL` | Nombre de la cooperativa |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha de alta |

## `usuarios`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | PK, identity | Identificador |
| `nombre` | `TEXT` | `NOT NULL` | Nombre de la persona |
| `rol` | `TEXT` | `NOT NULL`, `CHECK (rol IN ('cooperativa','comprador'))` | Tipo de usuario |
| `cooperativa_id` | `BIGINT` | FK → `cooperativas(id)` `ON DELETE RESTRICT` | Cooperativa a la que pertenece; solo si el rol es `cooperativa` |

Restricción extra: `CHECK ((rol = 'cooperativa' AND cooperativa_id IS NOT NULL) OR (rol = 'comprador' AND cooperativa_id IS NULL))`.

## `productos`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | PK, identity | Identificador |
| `cooperativa_id` | `BIGINT` | `NOT NULL`, FK → `cooperativas(id)` `ON DELETE RESTRICT` | Cooperativa dueña |
| `nombre` | `TEXT` | `NOT NULL` | Nombre visible en el catálogo |
| `descripcion` | `TEXT` | — | Descripción opcional |
| `precio` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (precio >= 0)` | Precio actual en ARS |
| `stock` | `INTEGER` | `NOT NULL DEFAULT 0`, `CHECK (stock >= 0)` | Unidades disponibles |
| `activo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | `false` = dado de baja (no se borra, para conservar el historial) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Alta |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Última edición |

Restricción extra: `UNIQUE (id, cooperativa_id)`, necesaria para la FK compuesta de `lineas_pedido`.

## `pedidos`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | PK, identity | Identificador |
| `comprador_id` | `BIGINT` | `NOT NULL`, FK → `usuarios(id)` `ON DELETE RESTRICT` | Quién compró (usuario con rol `comprador`) |
| `cooperativa_id` | `BIGINT` | `NOT NULL`, FK → `cooperativas(id)` `ON DELETE RESTRICT` | La única cooperativa del pedido |
| `estado` | `TEXT` | `NOT NULL DEFAULT 'recibido'`, `CHECK (estado IN ('recibido','preparado','entregado'))` | Avanza solo `recibido` → `preparado` → `entregado` |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Momento en que se confirmó la compra |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Último cambio de estado |

Restricción extra: `UNIQUE (id, cooperativa_id)`.

El total no se guarda: se calcula como `SUM(precio_unitario * cantidad)` de sus líneas.

Los estados se usan con los mismos valores en español en la base y en la API.

## `lineas_pedido`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `pedido_id` | `BIGINT` | `NOT NULL`, PK (con `producto_id`) | Pedido al que pertenece |
| `producto_id` | `BIGINT` | `NOT NULL`, PK (con `pedido_id`) | Producto comprado |
| `cooperativa_id` | `BIGINT` | `NOT NULL` | Repetida a propósito para garantizar que la línea sea de la misma cooperativa que el pedido |
| `nombre_producto` | `TEXT` | `NOT NULL` | Copia del nombre al momento de la compra |
| `precio_unitario` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (precio_unitario >= 0)` | Copia del precio al momento de la compra |
| `cantidad` | `INTEGER` | `NOT NULL`, `CHECK (cantidad > 0)` | Unidades |

FKs compuestas:

- `(pedido_id, cooperativa_id)` → `pedidos(id, cooperativa_id)` `ON DELETE CASCADE`
- `(producto_id, cooperativa_id)` → `productos(id, cooperativa_id)` `ON DELETE RESTRICT`

Así la base rechaza un pedido de la cooperativa A que contenga un producto de la cooperativa B.

## Regla de stock

El stock baja únicamente al confirmar la compra (`POST /api/pedidos`), en una sola transacción:

1. **Antes de tocar el stock** se buscan todos los productos del pedido. Si alguno no existe o está dado de baja (`activo = false`), se hace `ROLLBACK` y se responde `404`. Este caso nunca devuelve `409`.
2. Por cada línea: `UPDATE productos SET stock = stock - $cantidad WHERE id = $producto_id AND cooperativa_id = $cooperativa_id AND activo AND stock >= $cantidad`.
3. Como el paso 1 ya confirmó que el producto existe y está activo, que el `UPDATE` modifique 0 filas solo puede significar **falta de stock**. En ese caso:
   - se hace `ROLLBACK`;
   - se responde `409` con `{ "error": "No hay stock suficiente de '<nombre>' (quedan <n>)" }`, donde `<n>` es el stock actual del producto;
   - no se crea el pedido ni se descuenta stock.
4. Se insertan `pedidos` y `lineas_pedido`, copiando el nombre y el precio vigentes, y se hace `COMMIT`.

El `WHERE stock >= cantidad` evita stock negativo cuando dos compras ocurren a la vez.

## Formato de errores

Todos los errores de la API responden con el código HTTP correspondiente y el cuerpo:

```json
{ "error": "mensaje" }
```

## Endpoints

### Convenciones

- Todas las rutas llevan el prefijo `/api`.
- **Identificación (MVP, sin contraseña):** cada request envía el header `X-Usuario-Id: <id>`. El back busca ese usuario en `usuarios` y toma de ahí su `rol` y su `cooperativa_id`. El comprador y la cooperativa nunca se leen del body. El uso de un token queda como mejora a futuro.
- IDs, precios, subtotales y totales se envían como **números** en el JSON (`9001`, `12500`, `33000.5`).
- Los precios y el total siempre los calcula el back con el precio de la base. El front nunca los envía.
- Si un pedido es de otro comprador o de otra cooperativa, la respuesta es `404`, igual que si no existiera.
- Errores: `{ "error": "mensaje" }` con el código HTTP correspondiente.

Errores comunes a los 3 endpoints:

| HTTP | Cuándo | Ejemplo |
|---|---|---|
| `401` | Falta `X-Usuario-Id`, no es un entero positivo o no corresponde a ningún usuario | `{ "error": "Usuario no identificado" }` |
| `403` | El rol del usuario no puede usar ese endpoint (no aplica a `GET`, que admite los dos roles) | `{ "error": "Solo un comprador puede crear pedidos" }` |

### Recurso pedido

Lo devuelven los 3 endpoints:

```json
{
  "id": 9001,
  "cooperativaId": 7,
  "compradorId": 42,
  "estado": "recibido",
  "creadoEn": "2026-12-07T15:00:00Z",
  "actualizadoEn": "2026-12-07T15:00:00Z",
  "items": [
    { "productoId": 101, "nombreProducto": "Bufanda de lana", "precioUnitario": 12500, "cantidad": 2, "subtotal": 25000 },
    { "productoId": 102, "nombreProducto": "Gorro andino", "precioUnitario": 8000, "cantidad": 1, "subtotal": 8000 }
  ],
  "total": 33000
}
```

`subtotal` es `precioUnitario * cantidad`. `total` es la suma de los subtotales. Los dos se calculan en el back.

### 1. Crear pedido

**`POST /api/pedidos`**: lo usa solo el **comprador**.

Body (solo `items`):

```json
{
  "items": [
    { "productoId": 101, "cantidad": 2 },
    { "productoId": 102, "cantidad": 1 }
  ]
}
```

El back hace estos pasos en orden, dentro de una única transacción:

1. Valida el body.
2. Busca los productos y verifica que existan y estén activos.
3. Deduce la cooperativa de los productos, que tienen que ser todos de la misma.
4. Descuenta el stock (ver [Regla de stock](#regla-de-stock)).
5. Copia el nombre y el precio de la base en `lineas_pedido`.
6. Crea el pedido con estado `recibido`.

**`201 Created`** con el recurso pedido y el header `Location: /api/pedidos/9001`.

| HTTP | Cuándo | Ejemplo |
|---|---|---|
| `400` | Falta `items` o está vacío; `productoId` o `cantidad` no son enteros positivos; un `productoId` está repetido; vienen campos no permitidos (`precio`, `total`, `cooperativaId`, etc.) | `{ "error": "La cantidad debe ser un entero mayor a 0" }` |
| `400` | Los productos son de cooperativas distintas | `{ "error": "Todos los productos de un pedido deben ser de la misma cooperativa" }` |
| `404` | Un producto no existe o está dado de baja | `{ "error": "Producto 101 no encontrado" }` |
| `400` | Una `cantidad` es mayor a 10 | `{ "error": "La cantidad máxima por producto es 10" }` |
| `409` | No hay stock suficiente | `{ "error": "No hay stock suficiente de 'Bufanda de lana' (quedan 1)" }` |

Ante cualquier error no se crea el pedido ni se descuenta stock.

### 2. Consultar pedido

**`GET /api/pedidos/:id`**: lo usan el **comprador dueño** del pedido y la **cooperativa** del pedido.

No lleva body.

**`200 OK`** con el recurso pedido, que muestra el `estado` y el `actualizadoEn` actuales.

| HTTP | Cuándo | Ejemplo |
|---|---|---|
| `400` | `:id` no es un entero positivo | `{ "error": "Id de pedido inválido" }` |
| `404` | El pedido no existe, es de otro comprador o es de otra cooperativa | `{ "error": "Pedido no encontrado" }` |

El filtro va en la consulta: `WHERE id = $1 AND comprador_id = $usuario` para el comprador y `WHERE id = $1 AND cooperativa_id = $cooperativa` para la cooperativa.

### 3. Cambiar estado

**`PATCH /api/pedidos/:id/estado`**: lo usa solo la **cooperativa** del pedido.

Body:

```json
{ "estado": "preparado" }
```

**`200 OK`** con el recurso pedido, ya con el nuevo `estado` y el `actualizadoEn` actualizado.

Solo hay dos transiciones válidas: `recibido` → `preparado` y `preparado` → `entregado`.

| HTTP | Cuándo | Ejemplo |
|---|---|---|
| `400` | `:id` no es un entero positivo; falta `estado` o no es `recibido`, `preparado` ni `entregado`; vienen campos no permitidos | `{ "error": "Estado inválido" }` |
| `400` | La transición no es válida: retroceder, saltear un estado o repetir el actual. El mensaje indica cuál es el estado siguiente | `{ "error": "El pedido está en recibido; el estado siguiente es preparado" }` |
| `400` | El pedido ya está `entregado` | `{ "error": "El pedido ya está entregado; no tiene estado siguiente" }` |
| `404` | El pedido no existe o es de otra cooperativa | `{ "error": "Pedido no encontrado" }` |

Para que dos cambios simultáneos no se pisen, el estado esperado va en el `WHERE`: `UPDATE pedidos SET estado = $nuevo, actualizado_en = NOW() WHERE id = $1 AND cooperativa_id = $cooperativa AND estado = $anterior`. Si no actualiza ninguna fila porque otro cambio llegó antes, se vuelve a leer el pedido y se responde como siempre: `404` si no existe o es de otra cooperativa, o `400` con el estado siguiente.

## Estructura en Express

```
api/
├── package.json
├── tsconfig.json
├── src/
│   ├── app.ts
│   ├── servidor.ts
│   ├── db.ts
│   ├── errores.ts
│   ├── middlewares/
│   │   ├── identificarUsuario.ts
│   │   └── exigirRol.ts
│   ├── rutas/
│   │   └── pedidos.rutas.ts
│   ├── controladores/
│   │   └── pedidos.controlador.ts
│   ├── servicios/
│   │   ├── pedidos.servicio.ts
│   │   └── pedidos.estados.ts
│   ├── validaciones/
│   │   └── pedidos.validaciones.ts
│   └── tipos/
│       ├── express.d.ts
│       └── pedidos.tipos.ts
└── tests/
    ├── pedidos.validaciones.test.ts
    ├── pedidos.estados.test.ts
    └── pedidos.api.test.ts
```

### Configuración

- `package.json`: dependencias y scripts `test` y `build`.
  - Dependencias: `express` y `pg`.
  - Dependencias de desarrollo: `typescript`, `vitest`, `supertest`, `@types/express`, `@types/pg`, `@types/supertest` y `@types/node`.
- `tsconfig.json`: TypeScript estricto (`strict: true`).

### Base de la app

- `src/app.ts`: crea la app de Express, monta `express.json()`, las rutas bajo `/api/pedidos` y el manejador de errores. Exporta la app sin `listen`, para poder probarla con Supertest.
- `src/servidor.ts`: importa la app y la pone a escuchar en el puerto.
- `src/db.ts`: crea el `Pool` de `pg` con `process.env.DATABASE_URL` y define `enTransaccion(fn)`, que hace `BEGIN` / `COMMIT` / `ROLLBACK`.
- `src/errores.ts`: la clase `ErrorHttp(status, mensaje)` y el middleware que transforma cualquier error en `{ "error": "mensaje" }`. Un JSON mal formado responde `400`; un error inesperado, `500` sin detalles internos.

### Middlewares

- `src/middlewares/identificarUsuario.ts`: lee `X-Usuario-Id`, busca el usuario y lo deja en `req.usuario`. Si el header falta, es inválido o el usuario no existe, responde `401`.
- `src/middlewares/exigirRol.ts`: `exigirRol('comprador' | 'cooperativa')`. Si el rol no corresponde, responde `403`.

### Pedidos

- `src/rutas/pedidos.rutas.ts`: define los 3 endpoints y encadena, en este orden, identificar usuario → exigir rol → validar → controlador. `GET` no usa exigir rol.
- `src/controladores/pedidos.controlador.ts`: toma los datos ya validados, llama al servicio y responde `201` (con `Location`) o `200`. No tiene lógica de negocio.
- `src/servicios/pedidos.servicio.ts`: la lógica y el SQL de crear, consultar y cambiar estado:
  - transacción y descuento de stock;
  - error si los productos son de cooperativas distintas;
  - filtro por comprador o cooperativa, con `404` para pedidos ajenos;
  - `UPDATE` con el estado anterior en el `WHERE`;
  - conversión de `NUMERIC` a número y totales calculados en SQL.
- `src/servicios/pedidos.estados.ts`: función pura `estadoSiguiente(estado)` y el mensaje de transición inválida ("el estado siguiente es…").
- `src/validaciones/pedidos.validaciones.ts`: funciones escritas a mano, sin librerías, que validan el body de creación, el `:id` y el body de estado. Si algo no es válido, lanzan `ErrorHttp(400, …)`.

### Tipos

- `src/tipos/express.d.ts`: agrega `req.usuario` (`{ id, rol, cooperativaId }`) al tipo `Request`, para no usar `any`.
- `src/tipos/pedidos.tipos.ts`: tipos del dominio (`EstadoPedido`, `ItemPedidoEntrada`, `Pedido`, `LineaPedido`) y tipos de las filas de la base.

### Tests (Vitest + Supertest)

- `tests/pedidos.validaciones.test.ts`: unitarios de las validaciones (items vacíos, cantidad 0, `productoId` repetido, campos no permitidos).
- `tests/pedidos.estados.test.ts`: unitarios de las transiciones (avanzar, retroceder, saltear, `entregado`) y de sus mensajes.
- `tests/pedidos.api.test.ts`: los 3 endpoints contra una base de prueba, con los casos 201/200, 400, 401, 403, 404 y 409.

## Validaciones y errores

Las validaciones siguen el orden de la ruta: identificar usuario → exigir rol (excepto en `GET`) → validar → controlador → servicio. Se responde con el primer error que aparezca.

Cualquier error inesperado responde `500` con `{ "error": "Error interno del servidor" }`, sin detalles internos. Lo maneja `src/errores.ts`.

### `POST /api/pedidos`

| Qué se valida | Dónde | Código | Mensaje |
|---|---|---|---|
| El body es JSON válido | `src/errores.ts` | 400 | `El cuerpo no es un JSON válido` |
| `X-Usuario-Id` existe, es entero positivo y corresponde a un usuario | `src/middlewares/identificarUsuario.ts` | 401 | `Usuario no identificado` |
| El rol es `comprador` | `src/middlewares/exigirRol.ts` | 403 | `Solo un comprador puede crear pedidos` |
| No vienen campos no permitidos (`precio`, `total`, `cooperativaId`, etc.) | `src/validaciones/pedidos.validaciones.ts` | 400 | `Campo no permitido: <campo>` |
| `items` existe y no está vacío | `src/validaciones/pedidos.validaciones.ts` | 400 | `El pedido debe tener al menos un producto` |
| Cada `productoId` es entero positivo | `src/validaciones/pedidos.validaciones.ts` | 400 | `El id de producto debe ser un entero positivo` |
| Cada `cantidad` es entero positivo | `src/validaciones/pedidos.validaciones.ts` | 400 | `La cantidad debe ser un entero mayor a 0` |
| Ninguna `cantidad` es mayor a 10 | `src/validaciones/pedidos.validaciones.ts` | 400 | `La cantidad máxima por producto es 10` |
| No hay `productoId` repetidos | `src/validaciones/pedidos.validaciones.ts` | 400 | `El producto <id> está repetido` |
| Cada producto existe y está activo | `src/servicios/pedidos.servicio.ts` | 404 | `Producto <id> no encontrado` |
| Todos los productos son de la misma cooperativa | `src/servicios/pedidos.servicio.ts` | 400 | `Todos los productos de un pedido deben ser de la misma cooperativa` |
| Hay stock suficiente | `src/servicios/pedidos.servicio.ts` | 409 | `No hay stock suficiente de '<nombre>' (quedan <n>)` |

### `GET /api/pedidos/:id`

| Qué se valida | Dónde | Código | Mensaje |
|---|---|---|---|
| `X-Usuario-Id` existe, es entero positivo y corresponde a un usuario | `src/middlewares/identificarUsuario.ts` | 401 | `Usuario no identificado` |
| `:id` es entero positivo | `src/validaciones/pedidos.validaciones.ts` | 400 | `Id de pedido inválido` |
| El pedido existe y es del comprador o de la cooperativa del usuario | `src/servicios/pedidos.servicio.ts` | 404 | `Pedido no encontrado` |

### `PATCH /api/pedidos/:id/estado`

| Qué se valida | Dónde | Código | Mensaje |
|---|---|---|---|
| El body es JSON válido | `src/errores.ts` | 400 | `El cuerpo no es un JSON válido` |
| `X-Usuario-Id` existe, es entero positivo y corresponde a un usuario | `src/middlewares/identificarUsuario.ts` | 401 | `Usuario no identificado` |
| El rol es `cooperativa` | `src/middlewares/exigirRol.ts` | 403 | `Solo la cooperativa puede cambiar el estado` |
| `:id` es entero positivo | `src/validaciones/pedidos.validaciones.ts` | 400 | `Id de pedido inválido` |
| No vienen campos no permitidos (cualquiera que no sea `estado`) | `src/validaciones/pedidos.validaciones.ts` | 400 | `Campo no permitido: <campo>` |
| `estado` existe y es `recibido`, `preparado` o `entregado` | `src/validaciones/pedidos.validaciones.ts` | 400 | `Estado inválido` |
| El pedido existe y es de la cooperativa del usuario | `src/servicios/pedidos.servicio.ts` | 404 | `Pedido no encontrado` |
| El pedido no está `entregado` | `src/servicios/pedidos.estados.ts` | 400 | `El pedido ya está entregado; no tiene estado siguiente` |
| El estado pedido es el siguiente del actual (no retrocede, no saltea, no repite) | `src/servicios/pedidos.estados.ts` | 400 | `El pedido está en <actual>; el estado siguiente es <siguiente>` |
| El `UPDATE` no modificó filas porque otro cambio llegó antes | `src/servicios/pedidos.servicio.ts` | 404 / 400 | Se vuelve a leer el pedido y se responde con la fila que corresponda de las dos anteriores o con `Pedido no encontrado` |
