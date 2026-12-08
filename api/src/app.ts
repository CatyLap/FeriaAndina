import express, { type NextFunction, type Request, type Response } from 'express';

export const app = express();
app.use(express.json());

app.get('/salud', (_req, res) => {
  res.json({ ok: true });
});

// TAREA M3: acá se conecta la ruta GET /productos.

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejador único de errores: siempre { error }, sin detalles internos.
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
});
