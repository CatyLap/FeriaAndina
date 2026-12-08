import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { listarProductosPorCooperativa } from '../src/servicios/productos.servicio.js';

// Se reemplaza el servicio: estos tests no tocan la base real.
vi.mock('../src/servicios/productos.servicio.js', () => ({
  PRODUCTOS_POR_PAGINA: 20,
  listarProductosPorCooperativa: vi.fn(),
}));

const listarMock = vi.mocked(listarProductosPorCooperativa);

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('GET /productos', () => {
  it('responde 200 con la página y los productos de la cooperativa', async () => {
    listarMock.mockResolvedValue([
      { id: 21, nombre: 'Dulce de cayote', precio: 3500, stock: 20 },
      { id: 22, nombre: 'Quinoa orgánica', precio: 4200, stock: 15 },
    ]);

    const respuesta = await request(app).get('/productos?cooperativaId=1&pagina=2');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      pagina: 2,
      productos: [
        { id: 21, nombre: 'Dulce de cayote', precio: 3500, stock: 20 },
        { id: 22, nombre: 'Quinoa orgánica', precio: 4200, stock: 15 },
      ],
    });
    expect(listarMock).toHaveBeenCalledWith(1, 2);
  });

  it('usa la página 1 si no se envía pagina', async () => {
    listarMock.mockResolvedValue([]);

    const respuesta = await request(app).get('/productos?cooperativaId=1');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ pagina: 1, productos: [] });
    expect(listarMock).toHaveBeenCalledWith(1, 1);
  });

  it('responde 400 si falta cooperativaId', async () => {
    const respuesta = await request(app).get('/productos');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'El parámetro cooperativaId es obligatorio' });
    expect(listarMock).not.toHaveBeenCalled();
  });

  it.each(['abc', '-1', '1.5', '0'])('responde 400 si cooperativaId es "%s"', async (valor) => {
    const respuesta = await request(app).get(`/productos?cooperativaId=${valor}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'cooperativaId debe ser un entero positivo' });
    expect(listarMock).not.toHaveBeenCalled();
  });

  it.each(['0', 'abc', '-2'])('responde 400 si pagina es "%s"', async (valor) => {
    const respuesta = await request(app).get(`/productos?cooperativaId=1&pagina=${valor}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'pagina debe ser un entero positivo (empieza en 1)' });
    expect(listarMock).not.toHaveBeenCalled();
  });

  it('responde 500 genérico sin exponer el error interno', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    listarMock.mockRejectedValue(new Error('connection refused at 10.0.0.5:5432'));

    const respuesta = await request(app).get('/productos?cooperativaId=1');

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
  });
});
