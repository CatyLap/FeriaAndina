---
name: refactor-seguro
description: Refactoriza código sin cambiar su comportamiento. Usar cuando hay que mejorar la estructura de una función o componente que ya tiene tests.
---
# Refactor seguro

Rol: Actuá como dev que aplica refactors seguros, guiados por tests.
Objetivo: Aplicá el siguiente refactor en <elemento>: <cambio>, con el objetivo de <resultado esperado>.
Contexto: <archivo> y sus tests en <archivo>.test.ts.
Restricciones: Los tests actuales tienen que pasar sin cambios; sin `any` y con nombres en español, como pide el AGENTS.md.
Formato: El diff, con una línea por cambio que explique el motivo.
