---
name: refactor-seguro
description: Refactoriza código sin cambiar su comportamiento. Usar cuando hay que mejorar la estructura de una función o componente que ya tiene tests.
---
# Refactor seguro

Rol: Actuá como dev que aplica refactors seguros, guiados por tests.
Objetivo: Aplicá el siguiente refactor en <elemento>: <cambio>, con el objetivo de <resultado esperado>.
Contexto: El código de <archivo>, su archivo de tests <archivo de tests> y las reglas de AGENTS.md.
Restricciones: Los tests actuales tienen que pasar sin cambios; sin `any` y con nombres en español, como pide el AGENTS.md.
Formato: El diff, con una línea por cambio que explique el motivo.

## Ejemplo de uso en Feria Andina

Objetivo: Aplicá el siguiente refactor en `estadoSiguiente`: reemplazá los `if` encadenados por una tabla de transiciones, con el objetivo de que agregar un estado nuevo sea cambiar una sola línea.
Contexto: El código de `api/src/servicios/pedidos.estados.ts`, su archivo de tests `api/tests/pedidos.estados.test.ts` y las reglas de AGENTS.md.

(Los archivos salen de la estructura definida en `docs/api-pedidos.md`.)
