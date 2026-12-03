# Comparativa M1 · calcularTotal

## Herramientas usadas
- Herramienta A: **GitHub Copilot** en VS Code, modo Agent "Interactivo" (plan gratuito; el modelo lo eligió el plan: MAI Code 2 Flash y después GPT-6 Luna). Rama `copilot/calcular-total`.
- Herramienta B: **Claude Code** desde la terminal, en modo manual (plan Claude Pro; modelo Opus 5.5). Rama `claude/calcular-total`.

Las dos partieron del mismo `main`, con las mismas reglas: Copilot lee `AGENTS.md` y `.github/copilot-instructions.md`; Claude Code lee `CLAUDE.md`, que importa `AGENTS.md`. A las dos les di **exactamente el mismo prompt** de la consigna, después **la misma pregunta de casos borde** y por último **el mismo prompt de corrección**.

## Comparación
| Criterio | Copilot | Claude Code |
|---|---|---|
| Tiempo hasta versión aceptable | ~70 min ¹ | ~30 min ² |
| Correcciones necesarias | 1 | 1 |
| Tests: ¿pasan? | No se pudieron correr ³ | No se pudieron correr; verificó la lógica con Node ⁴ |
| Tests: ¿cubren casos borde? | Sí, tras la corrección | Sí, agrupados y con límites (0 y 1) |
| Fidelidad a AGENTS.md | ✅ Sin `any`, en español, sin dependencias | ✅ Igual, y citó la regla de dependencias |
| Casos borde que detectó | 19 (varios poco realistas) | 7 (más enfocados) + error de redondeo ⁵ |
| Control y permisos | Pidió leer una carpeta fuera del proyecto (rechazado) | Mostró cada cambio antes de escribirlo |

**Notas**
1. 14:10 a ~15:20, con una pausa y tiempo perdido por abrir sin querer una ventana sin el proyecto.
2. 15:28 a 15:58, incluida la configuración de la primera vez.
3. El repo no tiene `package.json` ni Vitest. Copilot intentó correr `npm test` dos veces antes de aceptarlo.
4. Probó una copia en JavaScript con 15 casos: todos dieron lo esperado. Prueba la lógica, no el archivo real.
5. Con un precio de 10000.005, el redondeo devuelve 10000 en vez de 10000.01. Copilot no lo detectó, y el error está en las dos versiones.

**Evidencia**
- Código de Copilot: rama [`copilot/calcular-total`](https://github.com/CatyLap/FeriaAndina/tree/copilot/calcular-total), commit [`a33acbb`](https://github.com/CatyLap/FeriaAndina/commit/a33acbb) (2 archivos, 91 líneas).
- Código de Claude Code: rama [`claude/calcular-total`](https://github.com/CatyLap/FeriaAndina/tree/claude/calcular-total), commit [`9a843b7`](https://github.com/CatyLap/FeriaAndina/commit/9a843b7) (2 archivos, 107 líneas).
- Salida de Copilot al intentar los tests: "el repositorio no tiene `package.json`, así que `npm test` no está configurado".
- Prueba del redondeo (la misma línea está en las dos versiones):

```js
const redondear = t => Math.round((t + Number.EPSILON) * 100) / 100;
redondear(10.99 * 3 * 0.9); // 29.67  ✅ (caso del test con descuento)
redondear(10000.005);       // 10000  ❌ (debería ser 10000.01)
```

## Qué acepté, qué corregí y por qué
- **Acepté** la estructura de las dos versiones: el tipo `ItemCarrito` sin `any`, el `?? 0` para el descuento opcional y el redondeo a 2 decimales.
- **Corregí** las validaciones. La primera versión de las dos herramientas solo rechazaba cantidades negativas. Las ajusté para que coincidan con `database/schema.sql` (tabla `order_items`):
  - Cantidad entera y mayor que 0, porque `quantity` es `INTEGER` con `CHECK (quantity > 0)`. Por eso tampoco se aceptan decimales ni cantidad 0.
  - Precio finito y mayor o igual a 0, porque `unit_price` tiene `CHECK (unit_price >= 0)`.
  - Descuento opcional entre 0 y 1, como decía el prompt, pero que el código no controlaba.
- **No acepté**:
  - La lectura de una carpeta fuera del proyecto que pidió Copilot, porque no tenía relación con la tarea.
  - Los permisos de "no volver a preguntar" ni el modo automático, para revisar cada paso.
  - Instalar Vitest por ahora: AGENTS.md pide no sumar dependencias sin acordarlo.
- **Dejé pendiente**: el redondeo con montos grandes (conviene calcular en centavos) y configurar Vitest para poder correr los tests.

## Un caso borde que el prompt no contemplaba
**Descuento fuera de rango.** El prompt dice que el descuento va de 0 a 1, pero no pide validarlo. Con `{ precio: 1000, cantidad: 1, descuento: 1.5 }`, la primera versión devolvía **-500**: el carrito le "debería" plata al cliente. Con un descuento negativo, en cambio, el precio subía. Lo detecté revisando el código, antes de preguntarle a la IA. Ahora la función lanza `Error("Descuento inválido")`.

## Para qué tarea usaría cada herramienta
Aunque ambas recibieron exactamente las mismas instrucciones, Claude Code demostró mayor capacidad para detectar falencias del prompt por iniciativa propia (el descuento fuera de rango y el error de redondeo con montos grandes) y me pidió confirmación ante cada decisión importante. Esa combinación de autonomía y control me dio más confianza para trabajar a la par. Copilot me resultó más práctico para tener a mano dentro del editor sin cortar mi ritmo de escritura. Hay que tener en cuenta que usé Copilot en el plan gratuito, que cambió de modelo entre pedidos, así que la comparación no es del todo pareja. Si tuviera que dividir su uso, me quedaría con Copilot para consultas chicas o cambios puntuales, y con Claude Code para tareas más complejas o que toquen varios archivos.
