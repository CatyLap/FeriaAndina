// Validaciones de GET /productos, escritas a mano (sin librerías).

export interface ConsultaProductos {
  cooperativaId: number;
  pagina: number;
}

export type ResultadoValidacion<T> =
  | { ok: true; datos: T }
  | { ok: false; error: string };

// Límite de INTEGER en PostgreSQL: un número mayor haría fallar la consulta.
const ENTERO_MAXIMO = 2_147_483_647;

// Acepta solo texto con dígitos ("1", "20"): rechaza "abc", "1.5", "-3", "0", "01" y valores repetidos.
function leerEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string' || !/^[1-9]\d*$/.test(valor)) {
    return null;
  }
  const numero = Number(valor);
  return numero <= ENTERO_MAXIMO ? numero : null;
}

export function validarConsultaProductos(
  consulta: Record<string, unknown>,
): ResultadoValidacion<ConsultaProductos> {
  if (consulta.cooperativaId === undefined) {
    return { ok: false, error: 'El parámetro cooperativaId es obligatorio' };
  }

  const cooperativaId = leerEnteroPositivo(consulta.cooperativaId);
  if (cooperativaId === null) {
    return { ok: false, error: 'cooperativaId debe ser un entero positivo' };
  }

  let pagina = 1;
  if (consulta.pagina !== undefined) {
    const paginaLeida = leerEnteroPositivo(consulta.pagina);
    if (paginaLeida === null) {
      return { ok: false, error: 'pagina debe ser un entero positivo (empieza en 1)' };
    }
    pagina = paginaLeida;
  }

  return { ok: true, datos: { cooperativaId, pagina } };
}
