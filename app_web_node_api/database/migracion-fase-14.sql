-- Fase 14 · Experiencia del cliente y administración
-- Pégalo completo en el SQL Editor de Neon (proyecto grupo15). No borra nada.
ALTER TABLE rutas ADD COLUMN IF NOT EXISTS precio_semicama NUMERIC(10, 2) NOT NULL DEFAULT 60 CHECK (precio_semicama > 0);
ALTER TABLE rutas ADD COLUMN IF NOT EXISTS precio_cama NUMERIC(10, 2) NOT NULL DEFAULT 85 CHECK (precio_cama > 0);
ALTER TABLE compras_pasajes ADD COLUMN IF NOT EXISTS descuento NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (descuento >= 0);
ALTER TABLE compras_pasajes ADD COLUMN IF NOT EXISTS cupon TEXT;
ALTER TABLE compras_pasajes ADD COLUMN IF NOT EXISTS id_ida INTEGER REFERENCES compras_pasajes (id);

CREATE TABLE IF NOT EXISTS cupones (
  codigo        TEXT PRIMARY KEY CHECK (codigo ~ '^[A-Z0-9-]{4,20}' AND char_length(codigo) <= 20),
  descripcion   TEXT NOT NULL CHECK (char_length(descripcion) BETWEEN 3 AND 120),
  porcentaje    INTEGER NOT NULL CHECK (porcentaje BETWEEN 1 AND 50),
  vigente_hasta DATE NOT NULL,
  usos_max      INTEGER CHECK (usos_max > 0),
  usos          INTEGER NOT NULL DEFAULT 0,
  id_usuario    INTEGER REFERENCES usuarios (id),
  activo        BOOLEAN NOT NULL DEFAULT TRUE,
  creado        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS resenas (
  id          SERIAL PRIMARY KEY,
  id_pasaje   INTEGER NOT NULL UNIQUE REFERENCES compras_pasajes (id) ON DELETE CASCADE,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id),
  estrellas   INTEGER NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
  comentario  TEXT CHECK (char_length(comentario) <= 500),
  creado      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS reembolsos (
  id          SERIAL PRIMARY KEY,
  entidad     TEXT NOT NULL CHECK (entidad IN ('pasaje', 'reserva')),
  id_entidad  INTEGER NOT NULL,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id),
  monto       NUMERIC(10, 2) NOT NULL CHECK (monto >= 0),
  motivo      TEXT NOT NULL,
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entidad, id_entidad)
);
CREATE TABLE IF NOT EXISTS canjes (
  id          SERIAL PRIMARY KEY,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id),
  puntos      INTEGER NOT NULL CHECK (puntos > 0),
  cupon       TEXT NOT NULL REFERENCES cupones (codigo),
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS campanas (
  id          SERIAL PRIMARY KEY,
  nombre      TEXT NOT NULL CHECK (char_length(nombre) BETWEEN 3 AND 80),
  segmento    TEXT NOT NULL CHECK (segmento IN ('todos', 'frecuente', 'regular', 'nuevo', 'inactivo')),
  mensaje     TEXT NOT NULL CHECK (char_length(mensaje) BETWEEN 5 AND 300),
  cupon       TEXT REFERENCES cupones (codigo),
  id_autor    INTEGER NOT NULL REFERENCES usuarios (id),
  creado      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS campana_clientes (
  id_campana  INTEGER NOT NULL REFERENCES campanas (id) ON DELETE CASCADE,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  PRIMARY KEY (id_campana, id_usuario)
);

-- Cupones de bienvenida para probar
INSERT INTO cupones (codigo, descripcion, porcentaje, vigente_hasta, usos_max) VALUES
  ('CUSCO10', '10 % en tu viaje a Cusco', 10, '2027-12-31', NULL),
  ('BIENVENIDA15', '15 % en tu primer viaje', 15, '2027-12-31', 500)
ON CONFLICT (codigo) DO NOTHING;

-- Comprobación: debe salir "listo · 6 · 2"
SELECT 'listo' AS migracion,
       (SELECT COUNT(*) FROM information_schema.tables WHERE table_name IN ('cupones', 'resenas', 'reembolsos', 'canjes', 'campanas', 'campana_clientes'))::int AS tablas_nuevas,
       (SELECT COUNT(*) FROM cupones WHERE codigo IN ('CUSCO10', 'BIENVENIDA15'))::int AS cupones;
