-- Tablas y datos de prueba para la tarea M3 (catálogo).
-- Nombres en español, según AGENTS.md.
-- Correr en pgAdmin (Query Tool) sobre la base feria_andina.
DROP TABLE IF EXISTS productos, cooperativas CASCADE;

CREATE TABLE cooperativas (
  id      SERIAL PRIMARY KEY,
  nombre  TEXT NOT NULL
);

CREATE TABLE productos (
  id              SERIAL PRIMARY KEY,
  cooperativa_id  INTEGER NOT NULL REFERENCES cooperativas(id),
  nombre          TEXT NOT NULL,
  descripcion     TEXT,
  precio          NUMERIC(12,2) NOT NULL CHECK (precio >= 0),
  stock           INTEGER NOT NULL CHECK (stock >= 0),
  costo_interno   NUMERIC(12,2),
  creado_en       TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO cooperativas (nombre) VALUES
  ('Manos de la Quebrada'),
  ('Tejedoras de la Puna');

-- 23 productos para la cooperativa 1 (así se ve la paginación de a 20)
INSERT INTO productos (cooperativa_id, nombre, descripcion, precio, stock, costo_interno)
SELECT 1, 'Producto de la Quebrada ' || n, 'Producto de prueba', 1000 + n * 150, n % 5, 500
FROM generate_series(1, 20) AS n;

INSERT INTO productos (cooperativa_id, nombre, descripcion, precio, stock, costo_interno) VALUES
  (1, 'Dulce de cayote', 'Frasco 450 g', 3500.00, 20, 1800.00),
  (1, 'Quinoa orgánica', 'Bolsa 1 kg', 4200.00, 15, 2500.00),
  (1, 'Papa andina', 'Bolsa 2 kg', 2800.00, 0, 1200.00),
  (2, 'Poncho de llama', 'Tejido en telar', 85000.00, 3, 40000.00),
  (2, 'Medias de llama', 'Talle único', 9000.00, 12, 4000.00);
