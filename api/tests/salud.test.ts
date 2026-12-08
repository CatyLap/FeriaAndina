import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

describe('GET /salud', () => {
  it('responde 200 con { ok: true }', async () => {
    const respuesta = await request(app).get('/salud');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ ok: true });
  });
});
