# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada

Claude Code en la terminal de VS Code, en **modo manual**: me pidió permiso antes de crear o cambiar cada archivo y antes de correr cada comando, y yo revisé cada uno.

Armé los prompts con la estructura de mi skill `nuevo-endpoint` del Módulo 2 (rol, objetivo, contexto, restricciones y formato). Le pedí **código, tests y documentación juntos**, y que primero me mostrara la lista de archivos y esperara mi OK.

- Prompt 1: endpoint `GET /productos` en `api/`.
- Prompt 2: slice `catalogo`, `Catalogo` y `TarjetaProducto` en `web/`.

Antes de empezar dejé una base sin código del catálogo (commit `0218207`). Así, los commits del catálogo muestran solo lo que hizo la IA y lo que ajusté yo:

| Commit | Qué tiene |
|---|---|
| `fb8fbd5` feat | endpoint GET /productos, validación, servicio, tests de la ruta, docs/api-productos.md |
| `94bed08` test | test del SQL del servicio (mi ajuste, decisión 3) |
| `6ddf21a` feat | slice catalogo, Catalogo, TarjetaProducto, CSS Modules y tests |

## Decisiones sobre el código de la IA

### 1. Sumar `id` a la respuesta, aunque el front no lo muestre
- Decisión: 🟢 aceptar
- Por qué: la consigna pide keys estables. El id del producto es único y no cambia, mientras que el índice o el nombre pueden generar problemas en React al reordenar o modificar la lista.
- Qué cambié: nada. La respuesta quedó `{ pagina, productos: [{ id, nombre, precio, stock }] }` y `Catalogo` usa `key={producto.id}`.

### 2. Columnas del SELECT
- Decisión: 🟢 aceptar
- Por qué: la tabla `productos` tiene una columna `costo_interno` que el front no usa y que no debería salir de la API. La IA trajo solo `id, nombre, precio, stock`, con los valores aparte (`$1`, `$2`, `$3`), así que no hay inyección SQL: PostgreSQL trata los valores como datos, nunca como parte del SQL.
- Qué cambié: nada.

### 3. Tests del endpoint con el servicio reemplazado por uno de mentira (`vi.mock`)
- Decisión: 🟡 ajustar
- Por qué: los 11 tests de la ruta reemplazan el servicio, así que **nunca ejecutan el SQL**. Si alguien cambiara la consulta a `SELECT *` con `${cooperativaId}`, los tests seguirían en verde.
- Qué cambié: le pedí un test aparte, `api/tests/productos.servicio.test.ts`, que reemplaza solo el pool de la base y revisa: que los valores vayan aparte y no dentro del texto del SQL, que se traigan solo las 4 columnas (sin `*` ni `costo_interno`), que la página 2 calcule OFFSET 20 y que el precio pase de texto a número. Lo comprobé rompiendo el código (ver abajo).

### 4. Crear la carpeta `web/src/componentes/`
- Decisión: 🟢 aceptar
- Por qué: AGENTS.md dice que no se cambie la estructura de carpetas, y la IA me preguntó antes de crearla. La acepté para mantener el orden y la claridad de la estructura: no mueve nada de lo que ya existía.
- Qué cambié: nada.

## Prueba de los tests

**Back.** En `api/src/servicios/productos.servicio.ts` cambié a propósito `WHERE cooperativa_id = $1` por `WHERE cooperativa_id = ${cooperativaId}`.
- Falló 1 de 16: `listarProductosPorCooperativa > manda los valores aparte en el array y no dentro del texto del SQL` (`expected 'SELECT id, nombre, precio, stock …' not to contain '987654'`).
- Los 11 tests de la ruta siguieron en verde. Eso confirma que el ajuste de la decisión 3 hacía falta.
- Volví a poner `$1`: 16 de 16 en verde.

**Front.** En `web/src/componentes/TarjetaProducto.tsx` cambié `producto.stock === 0` por `producto.stock < 0`.
- Falló 1 de 4: `TarjetaProducto > muestra «Sin stock» cuando el stock es 0` (`Unable to find an element with the text: Sin stock`; se veía «Stock: 0»).
- Como la base no permite stock negativo, con ese error «Sin stock» no aparecería nunca.
- Volví a `=== 0`: 4 de 4 en verde.

## Lo que sumaría al AGENTS.md

- Si un test reemplaza una capa con `vi.mock`, tiene que haber otro test que pruebe esa capa de verdad (por ejemplo, el SQL del servicio con el pool reemplazado).
- Para agregar archivos a un commit, nombrarlos uno por uno; nunca `git add .` (así no se cuela un `.env`).
