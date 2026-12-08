import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

/**
 * Slice catalogo: productos de una cooperativa traídos de GET /api/productos.
 * Maneja los estados de carga (cargando, exito, error) con createAsyncThunk.
 */

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface RespuestaProductos {
  pagina: number;
  productos: Producto[];
}

export interface ParametrosCatalogo {
  cooperativaId: number;
  pagina: number;
}

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error';

export interface EstadoCatalogo {
  productos: Producto[];
  pagina: number;
  estado: EstadoCarga;
  error: string | null;
  // Id del pedido en curso: se ignoran las respuestas de pedidos viejos o cancelados.
  idSolicitud: string | null;
}

const MENSAJE_GENERICO = 'No se pudo cargar el catálogo. Intentá de nuevo.';

const estadoInicial: EstadoCatalogo = {
  productos: [],
  pagina: 1,
  estado: 'inactivo',
  error: null,
  idSolicitud: null,
};

// La API responde { error: string } cuando algo falla (ver docs/api-productos.md).
function leerMensajeDeError(cuerpo: unknown): string | null {
  if (
    typeof cuerpo === 'object' &&
    cuerpo !== null &&
    'error' in cuerpo &&
    typeof cuerpo.error === 'string'
  ) {
    return cuerpo.error;
  }
  return null;
}

export const cargarProductos = createAsyncThunk<
  RespuestaProductos,
  ParametrosCatalogo,
  { rejectValue: string }
>('catalogo/cargarProductos', async ({ cooperativaId, pagina }, { rejectWithValue, signal }) => {
  const parametros = new URLSearchParams({
    cooperativaId: String(cooperativaId),
    pagina: String(pagina),
  });

  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/productos?${parametros.toString()}`, { signal });
  } catch {
    return rejectWithValue(MENSAJE_GENERICO);
  }

  if (!respuesta.ok) {
    const cuerpo: unknown = await respuesta.json().catch(() => null);
    return rejectWithValue(leerMensajeDeError(cuerpo) ?? MENSAJE_GENERICO);
  }

  return (await respuesta.json()) as RespuestaProductos;
});

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: estadoInicial,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductos.pending, (estado, accion) => {
        estado.estado = 'cargando';
        estado.error = null;
        estado.idSolicitud = accion.meta.requestId;
      })
      .addCase(cargarProductos.fulfilled, (estado, accion) => {
        if (estado.idSolicitud !== accion.meta.requestId) return;
        estado.estado = 'exito';
        estado.productos = accion.payload.productos;
        estado.pagina = accion.payload.pagina;
        estado.idSolicitud = null;
      })
      .addCase(cargarProductos.rejected, (estado, accion) => {
        if (estado.idSolicitud !== accion.meta.requestId) return;
        estado.estado = 'error';
        estado.error = accion.payload ?? MENSAJE_GENERICO;
        estado.idSolicitud = null;
      });
  },
});

export const catalogoReducer = catalogoSlice.reducer;
