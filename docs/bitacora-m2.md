# Bitácora M2 · Diseño de la API de pedidos

## Herramienta usada

**Claude Code** (v2.1.332, modelo Opus 5.5, plan Pro), desde la terminal de VS Code, en **modo manual**: cada vez que quería crear o editar un archivo me pedía permiso, así podía revisar el cambio antes de aceptarlo. En todos los prompts le pedí "no crees ni modifiques archivos todavía", para revisar la respuesta en pantalla antes de pasarla a `docs/api-pedidos.md`.

Usé la misma conversación para los 4 pasos, así cada prompt partía de lo ya aprobado. Además, cada prompt apunta a `docs/api-pedidos.md`, que iba creciendo paso a paso.

Para el paso 3 le pedí una segunda opinión a **GitHub Copilot**.

Como referencia para revisar usé el contrato que acordamos en el equipo en el proyecto integrador (M6, repo FeriaAndina-Integrador): Ari en back, Mari en calidad y yo en front.

## Cadena de prompts

### Paso 1 · Modelo de datos

- **Prompt:**
  > Rol: Actuá como dev backend con experiencia en PostgreSQL y APIs REST.
  > Objetivo: Proponé las tablas de cooperativas, productos y pedidos, con sus relaciones.
  > Contexto: Cada pedido es de una sola cooperativa y puede tener varios productos. El carrito no toca el stock; el stock baja cuando el comprador confirma la compra y se crea el pedido.
  > Restricciones: Solo lo del MVP, con nombres en español. No crees ni modifiques archivos todavía: mostrámelo acá para revisarlo.
  > Formato: Una tabla en Markdown por entidad, para docs/api-pedidos.md.
- **Qué revisé antes de mandarlo:** partí de un prompt que había armado en la práctica del M2, que decía "el stock baja al confirmar". Me pregunté si mis carritos sin confirmar descontarían stock y les quitarían productos a otros compradores. No: el carrito vive en el front, y el pedido se crea recién cuando el comprador toca "Confirmar pedido". La palabra "confirmar" era ambigua (¿confirma el comprador o la cooperativa?), así que reescribí el contexto. También cambié "tiene varios productos" por "**puede tener** varios productos", porque si no parecía que no se podía comprar un solo producto.
- **Qué revisé en la respuesta:** que respetara "solo lo del MVP", que todas las tablas que usa estuvieran definidas y que coincidiera con lo que decidimos en el integrador. La IA además detectó problemas reales de mi repo: `database/schema.sql` está en inglés, y `docs/api-contract.md` usa otro formato de error que el `AGENTS.md`.
- **Qué corregí y por qué:**
  1. **Estados en español** (`recibido`, `preparado`, `entregado`) en la base y en la API, como pide el `AGENTS.md` y como en el integrador.
  2. **Errores siempre `{ "error": "mensaje" }`**, como dice el `AGENTS.md`. Descarté el formato `{ error: { code, message, details } }` del contrato viejo.
  3. **Faltaba la tabla `usuarios`.** La IA la usaba (`comprador_id` apuntaba a `usuarios`) pero no la definía. En parte fue culpa de mi prompt, que solo pedía 3 entidades. La agregué con `id`, `nombre`, `rol` y `cooperativa_id` (solo para el rol cooperativa).
  4. **Saqué columnas que no son del MVP:** `ubicacion` en cooperativas y `entregado_en` en pedidos. La IA decía que `entregado_en` servía para el panel de ventas, pero en el equipo decidimos que el panel cuenta todos los pedidos confirmados, entregados o no.

### Paso 2 · Contrato de endpoints

- **Prompt:**
  > Rol: Actuá como dev backend que diseña APIs REST con Express.
  > Objetivo: Proponé el contrato de 3 endpoints: crear un pedido, consultar un pedido y cambiar su estado.
  > Contexto: El modelo de datos aprobado en docs/api-pedidos.md. Reglas del equipo: el comprador crea pedidos y ve solo los suyos; la cooperativa ve los de su cooperativa y es la única que cambia el estado; los estados solo avanzan recibido → preparado → entregado.
  > Restricciones: Rutas con prefijo /api; errores siempre { "error": "mensaje" }; el precio y el total los calcula el back con el precio de la base, nunca los manda el front; si el pedido es de otra cooperativa o de otro comprador, 404. Solo estos 3 endpoints. No crees ni modifiques archivos todavía.
  > Formato: Por cada endpoint: método, ruta, quién lo puede usar, body de ejemplo, respuesta exitosa y errores con su código HTTP.
- **Qué revisé:** que usara el modelo aprobado y que respetara las reglas del equipo. Esas las respetó: el precio lo calcula el back, los pedidos ajenos dan 404 y solo la cooperativa cambia el estado. Pero agregó cosas por su cuenta que no coincidían con el MVP.
- **Qué corregí y por qué:**
  1. **Sin token:** proponía `Authorization: Bearer <token>`. En el MVP el login es sin contraseña: el usuario se identifica con el header `X-Usuario-Id`. El token queda como **mejora a futuro**.
  2. **Números como números:** mandaba los IDs y los importes como texto (`"12500.00"`). Los dejé como números para que el front no tenga que convertirlos, igual que en el integrador.
  3. **El body de crear pedido trae solo `items`:** la IA pedía también `cooperativaId`. Cada producto ya sabe de qué cooperativa es, así que la deduce el back. Si los productos son de cooperativas distintas, responde 400.
  4. **Códigos de error:** datos inválidos 400 (no 422); producto inexistente o dado de baja 404; sin stock 409; transición de estado inválida **400** (la IA proponía 409). Elegí 400 por coherencia con el integrador, donde ya funciona así con tests, y porque el mensaje le dice a la cooperativa cuál es el estado siguiente.
  5. La IA me avisó de dos cambios que no le había pedido: corrigió `/pedidos` por `/api/pedidos` en la regla de stock, y dejó el 403 cuando el rol no corresponde. Los revisé y los acepté.

### Paso 3 · Estructura en Express

- **Prompt:**
  > Rol: Actuá como dev backend que organiza proyectos Express con TypeScript.
  > Objetivo: Proponé la estructura de carpetas y archivos para los 3 endpoints de pedidos, separando rutas, controladores, servicios y validaciones.
  > Contexto: El contrato aprobado en docs/api-pedidos.md y las reglas de AGENTS.md.
  > Restricciones: Solo lo necesario para los 3 endpoints de pedidos; nombres en español; sin dependencias nuevas. No crees ni modifiques archivos todavía.
  > Formato: El árbol de carpetas y, por cada archivo, una línea que diga qué hace.
- **Qué revisé:** que la estructura respetara lo que pide la consigna. Le pedí una segunda opinión a Copilot, que le puso 8,5/10 y dijo que "la aprobaría".
- **Qué corregí y por qué:** la IA agrupó todo en una carpeta `src/pedidos/` **en vez de** usar las carpetas `rutas/`, `controladores/`, `servicios/` y `validaciones/` que pide la consigna. Ni Claude Code ni Copilot lo marcaron como problema. Le pedí que usara las 4 carpetas separadas. También dejé ESLint para después, porque no es parte de este diseño. Lo que me gustó y quedó: no lee ni crea ningún `.env`, valida a mano sin sumar librerías y separa `estadoSiguiente` en una función pura, fácil de testear.

### Paso 4 · Validaciones y errores

- **Prompt:**
  > Rol: Actuá como dev backend que revisa validaciones y manejo de errores en APIs Express.
  > Objetivo: Para cada uno de los 3 endpoints de pedidos, listá qué se valida, en qué archivo de la estructura se valida, y con qué código HTTP y mensaje responde si falla.
  > Contexto: El modelo, los endpoints y la estructura aprobados en docs/api-pedidos.md.
  > Restricciones: No agregues reglas nuevas que no estén en el documento; si encontrás algo que falta o se contradice, avisame aparte. No crees ni modifiques archivos todavía.
  > Formato: Una tabla por endpoint con columnas: Qué se valida | Dónde | Código | Mensaje.
- **Qué revisé:** que no inventara reglas. Las respetó: donde el documento no definía un mensaje, puso "no definido". Además encontró 7 huecos o contradicciones en el documento.
- **Qué corregí y por qué:** estos son los 7 puntos que detectó Claude Code. Los revisé uno por uno: los 7 eran válidos y no descarté ninguno, pero en varios la solución la definí yo, no la IA.

| # | Qué detectó Claude Code | ¿Válido? | Cómo lo resolví |
|---|---|---|---|
| 1 | El 409 de la regla de stock también se daba con productos inexistentes o dados de baja, que en los endpoints eran 404 | Sí | Los productos se buscan **antes** de descontar stock: si no existen o están dados de baja, 404. El 409 queda solo para la falta de stock |
| 2 | Había dos mensajes distintos para el 409 | Sí | Quedó uno solo: `No hay stock suficiente de '<nombre>' (quedan <n>)`, el mismo formato del integrador |
| 3 | Faltaban 7 mensajes de error (JSON mal formado, items vacío, campos no permitidos, 500, etc.) | Sí | Se definieron cortos y en español. El 500 siempre dice "Error interno del servidor", sin detalles internos |
| 4 | No decía qué responder si dos cambios de estado llegan a la vez | Sí | Se vuelve a leer el pedido y se responde como siempre: 404 o 400 con el estado siguiente |
| 5 | No estaba definido si el PATCH acepta campos extra | Sí | Se rechazan con 400, igual que en el POST |
| 6 | No había límite de cantidad: un número gigante rompía la base (error 500) | Sí | **Decisión mía:** máximo de 10 unidades por producto (ver abajo) |
| 7 | El 403 de GET nunca podía pasar, porque los dos roles pueden consultar | Sí | En GET no se aplica el control de rol |

**Sobre el máximo de 10 unidades:** lo pensé para ventas al por menor. No surge de una regla de negocio existente, sino de una definición de MVP para evitar cantidades extremas que provoquen errores o comportamientos no contemplados. Es una hipótesis de diseño: si las cooperativas necesitan ventas mayoristas, se puede cambiar.

Al final revisé el documento completo para que el modelo, los endpoints, la estructura y los errores encajaran entre sí. Corregí a mano el título, que seguía diciendo "Modelo de datos".

## Una decisión que tomó el equipo (y no la IA)

**El carrito no descuenta stock; el stock baja cuando el comprador confirma la compra y se crea el pedido.** En la práctica del M2 el prompt decía "el stock baja al confirmar", pero en el equipo del integrador definimos el momento exacto: el carrito vive solo en el front y no reserva nada, y el pedido se crea cuando el comprador toca "Confirmar pedido". Ahí se descuenta el stock, en una transacción. Lo pensé desde mi experiencia como compradora: tengo muchos carritos llenos que nunca confirmo, y no deberían dejar a otros compradores sin stock. Esta decisión la escribimos nosotras en el contexto del prompt, para que la IA no la eligiera sola.

Otras decisiones nuestras que la IA tuvo que seguir:
- Un pedido es de una sola cooperativa (como una factura, que va a un solo proveedor).
- El login es sin contraseña en el MVP; el token queda para después.
- El máximo de 10 unidades por producto (decisión mía, pensando en venta minorista).

## Mirada desde mi rol de front

Aunque esta tarea fue de diseño de backend, en el equipo yo soy la responsable del front. Por eso revisé especialmente que los formatos de respuesta, los tipos de datos y los códigos HTTP fueran consistentes, para simplificar el consumo desde React y evitar conversiones innecesarias o lógica adicional en la interfaz. Por ejemplo:
- Elegí que los IDs y los importes viajen **como números** y no como texto, así el front no tiene que convertirlos antes de sumar.
- Mantuvimos **un único formato de error**, `{ "error": "mensaje" }`, así la pantalla muestra cualquier error de la misma forma.
- Los mensajes de error están en español y le dicen al usuario qué hacer (por ejemplo, "el estado siguiente es preparado"), así el front los puede mostrar tal cual.

## Qué skill usaría más y por qué

Elegiría **debug-error**. Como desarrolladora front, probablemente pase gran parte del tiempo integrando interfaces, consumiendo APIs y resolviendo problemas que aparecen al conectar distintas partes de la aplicación. Saber detectar y corregir errores rápido ayuda a que las funcionalidades sigan funcionando y mejora la experiencia del usuario.

También usaría mucho **refactor-seguro**, pero primero suele ser más urgente que la aplicación funcione correctamente antes de optimizar u ordenar el código.
