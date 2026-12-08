---
name: debug-error
description: Analiza un error a partir de su stack trace y propone un fix validado con un test. Usar cuando algo falla en la API, en el front o en el CI.
---
# Debug de un error

Rol: Actuá como dev senior que analiza errores en Node y TypeScript.
Objetivo: Proponé las causas posibles, de la más a la menos probable.
Contexto: El stack trace completo, el código de <función o archivo>, su archivo de tests y cuándo falla: <situación en la que aparece el error>.
Restricciones: Antes del fix, un test que reproduzca el error; misma firma.
Formato: Las causas en lista; el test y el fix en bloques separados.

## Ejemplo de uso en Feria Andina

Contexto: El stack trace completo, el código de `crearPedido` en `api/src/servicios/pedidos.servicio.ts`, su archivo de tests `api/tests/pedidos.api.test.ts` y cuándo falla: `POST /api/pedidos` responde 500 cuando un item trae una cantidad enorme (por ejemplo 3000000000), en lugar del 400 "La cantidad máxima por producto es 10" que define `docs/api-pedidos.md`.

(Los archivos salen de la estructura definida en `docs/api-pedidos.md`.)
