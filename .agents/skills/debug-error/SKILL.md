---
name: debug-error
description: Analiza un error a partir de su stack trace y propone un fix validado con un test. Usar cuando algo falla en la API, en el front o en el CI.
---
# Debug de un error

Rol: Actuá como dev senior que analiza errores en Node y TypeScript.
Objetivo: Proponé las causas posibles, de la más a la menos probable.
Contexto: El stack trace completo, el código de <función o archivo> y cuándo falla: <situación en la que aparece el error>.
Restricciones: Antes del fix, un test que reproduzca el error; misma firma.
Formato: Las causas en lista; el test y el fix en bloques separados.
