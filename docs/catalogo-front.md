# Catálogo de productos · front (web/)

Muestra los productos de una cooperativa (por ahora, la cooperativa 1, página 1) a partir de `GET /productos`.

## Slice `catalogo` (`web/src/store/catalogoSlice.ts`)

Está registrado en el store (`web/src/store/index.ts`) como `catalogo`.

### Estado

| Campo | Tipo | Descripción |
|---|---|---|
| `productos` | `Producto[]` | `{ id, nombre, precio, stock }` de la página actual |
| `pagina` | `number` | Página que devolvió la API |
| `estado` | `'inactivo' \| 'cargando' \| 'exito' \| 'error'` | Estado de la carga |
| `error` | `string \| null` | Mensaje para mostrar si falla |
| `idSolicitud` | `string \| null` | Id del pedido en curso (ver abajo) |

### Thunk `cargarProductos({ cooperativaId, pagina })`

Creado con `createAsyncThunk`. Llama a `GET /api/productos?cooperativaId=…&pagina=…`, y el proxy de Vite (`web/vite.config.ts`) le saca el `/api` y lo manda a la API en el puerto 3000.

| Estado | Cuándo |
|---|---|
| `inactivo` | Estado inicial, antes del primer pedido |
| `cargando` | `pending`: se envió el pedido |
| `exito` | `fulfilled`: guarda `productos` y `pagina` |
| `error` | `rejected`: guarda el `{ error }` de la API o, si falla la red, «No se pudo cargar el catálogo. Intentá de nuevo.» |

Las respuestas de pedidos viejos o cancelados se ignoran comparando `idSolicitud` con el `requestId` del pedido. Así, el doble montaje de `StrictMode` en desarrollo no muestra un error falso.

## Componente `Catalogo` (`web/src/componentes/Catalogo.tsx`)

- Al montarse despacha `cargarProductos({ cooperativaId: 1, pagina: 1 })` y, si se desmonta antes de que llegue la respuesta, cancela el pedido.
- Usa los hooks tipados `useAppDispatch` y `useAppSelector` de `web/src/store`.

| Estado | Qué muestra |
|---|---|
| `inactivo` / `cargando` | «Cargando productos…» (`role="status"`) |
| `error` | El mensaje de error (`role="alert"`) |
| `exito` sin productos | «Esta cooperativa todavía no tiene productos.» |
| `exito` con productos | Una lista `<ul>` con un `<li key={producto.id}>` y un `TarjetaProducto` por producto |

La grilla es responsive y sus estilos están en `Catalogo.module.css`.

## Componente `TarjetaProducto` (`web/src/componentes/TarjetaProducto.tsx`)

- **Props:** `{ producto: Producto }`.
- Muestra un `<article>` con:
  - el nombre como `<h2>`;
  - el precio en pesos argentinos con `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })` (por ejemplo, `3500` → «$ 3.500,00»);
  - «Stock: N» o, si el stock es `0`, «Sin stock» resaltado.
- Sus estilos están en `TarjetaProducto.module.css`.

## Tests

```bash
cd web
npm test
```

- `src/componentes/TarjetaProducto.test.tsx`: busca por rol y por texto. Revisa el nombre, el precio en ARS (también con centavos), el stock y el caso «Sin stock».
- `src/App.test.tsx`: renderiza la app con el `Provider` y un `fetch` simulado, así no necesita la API.

## Ver también

- [API de productos: GET /productos](./api-productos.md)
