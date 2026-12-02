-- =====================================================================
-- Grupo 15 · Viaje a Cusco
-- Una sola base de datos para TransAndino (pasajes) y el Aeropuerto (estacionamiento)
-- ---------------------------------------------------------------------
-- ATENCIÓN: "npm run db:init" ejecuta este archivo, que BORRA y vuelve a crear
-- las tablas, y luego carga los datos de prueba. Úsalo en la base del grupo.
-- =====================================================================

DROP TABLE IF EXISTS campana_clientes, campanas, canjes, reembolsos, resenas, cupones, imagenes, cajas, notas_cliente, estados_historial, pagos, reservas_estacionamiento,
  compras_pasajes, rutas, usuario_rol, usuarios CASCADE;

-- ---------- Común: un usuario, varios roles ----------
CREATE TABLE usuarios (
  id             SERIAL PRIMARY KEY,
  nombre         TEXT NOT NULL CHECK (char_length(nombre) BETWEEN 2 AND 80),
  correo         TEXT NOT NULL UNIQUE CHECK (correo = lower(correo)),
  password_hash  TEXT NOT NULL,
  dni            TEXT CHECK (char_length(dni) = 8 AND dni ~ '^[0-9]+'),
  celular        TEXT CHECK (char_length(celular) = 9 AND celular ~ '^9[0-9]+'),
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  creado         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- El rol de cada usuario en cada módulo (app). El menú de React se arma con esto.
CREATE TABLE usuario_rol (
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  modulo      TEXT NOT NULL CHECK (modulo IN ('transandino', 'aeropuerto')),
  rol         TEXT NOT NULL CHECK (rol IN ('cliente', 'administrador', 'empleado')),
  PRIMARY KEY (id_usuario, modulo)
);

-- ---------- TransAndino (Pérez Huamani) ----------
CREATE TABLE rutas (
  id              SERIAL PRIMARY KEY,
  origen          TEXT NOT NULL,
  destino         TEXT NOT NULL,
  duracion_horas  NUMERIC(4, 1) NOT NULL CHECK (duracion_horas > 0),
  hora_salida     TIME NOT NULL,                  -- salida diaria
  precio_semicama NUMERIC(10, 2) NOT NULL DEFAULT 60 CHECK (precio_semicama > 0),   -- 2.º piso
  precio_cama     NUMERIC(10, 2) NOT NULL DEFAULT 85 CHECK (precio_cama > 0),       -- 1.er piso
  activo          BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (origen, destino)
);

CREATE TABLE compras_pasajes (
  id             SERIAL PRIMARY KEY,
  codigo         TEXT NOT NULL UNIQUE,            -- PAS-00001
  id_usuario     INTEGER NOT NULL REFERENCES usuarios (id),
  id_ruta        INTEGER NOT NULL REFERENCES rutas (id),
  fecha_salida   TIMESTAMP NOT NULL,              -- hora de Perú
  hora_llegada   TIMESTAMP NOT NULL,              -- salida + duración de la ruta
  asiento        INTEGER NOT NULL CHECK (asiento BETWEEN 1 AND 40),
  tipo_asiento   TEXT NOT NULL DEFAULT 'semicama' CHECK (tipo_asiento IN ('semicama', 'cama')),
  equipaje_kg    NUMERIC(5, 1) NOT NULL DEFAULT 0 CHECK (equipaje_kg BETWEEN 0 AND 100),
  precio         NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
  descuento      NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (descuento >= 0),   -- cupón y/o ida y vuelta
  cupon          TEXT,
  id_ida         INTEGER REFERENCES compras_pasajes (id),                    -- pasaje de vuelta: su ida
  estado         TEXT NOT NULL DEFAULT 'registrado'
                 CHECK (estado IN ('registrado', 'pagado', 'abordado', 'cancelado')),
  creado         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Un asiento no se vende dos veces en el mismo viaje
CREATE UNIQUE INDEX compras_pasajes_asiento_libre
  ON compras_pasajes (id_ruta, fecha_salida, asiento) WHERE estado <> 'cancelado';

-- ---------- Aeropuerto (Mueras) ----------
CREATE TABLE reservas_estacionamiento (
  id                  SERIAL PRIMARY KEY,
  codigo              TEXT NOT NULL UNIQUE,       -- EST-00001
  id_usuario          INTEGER NOT NULL REFERENCES usuarios (id),
  id_pasaje           INTEGER UNIQUE REFERENCES compras_pasajes (id),  -- enlace con TransAndino
  tipo                TEXT NOT NULL DEFAULT 'auto' CHECK (tipo IN ('auto', 'bus')),
  placa               TEXT NOT NULL CHECK (char_length(placa) = 7 AND placa ~ '^[A-Z0-9]{3}-[A-Z0-9]{3}'),
  nombre_pasajero     TEXT NOT NULL,
  fecha_hora_entrada  TIMESTAMP NOT NULL,         -- hora de Perú
  horas               NUMERIC(5, 1) NOT NULL CHECK (horas > 0 AND horas <= 240),
  zona_vip            BOOLEAN NOT NULL DEFAULT FALSE,
  monto               NUMERIC(10, 2) NOT NULL CHECK (monto >= 0),
  zona                TEXT,                       -- zona asignada por el empleado (buses)
  estado              TEXT NOT NULL DEFAULT 'registrado'
                      CHECK (estado IN ('registrado', 'pagado', 'preparado', 'finalizado', 'cancelado')),
  creado              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Pagos de los dos módulos ----------
CREATE TABLE pagos (
  id                SERIAL PRIMARY KEY,
  codigo_operacion  TEXT NOT NULL UNIQUE,
  entidad           TEXT NOT NULL CHECK (entidad IN ('pasaje', 'reserva')),
  id_entidad        INTEGER NOT NULL,
  id_usuario        INTEGER NOT NULL REFERENCES usuarios (id),
  metodo            TEXT NOT NULL CHECK (metodo IN ('tarjeta', 'billetera', 'efectivo', 'pos')),
  monto             NUMERIC(10, 2) NOT NULL CHECK (monto >= 0),
  id_cajero         INTEGER REFERENCES usuarios (id),   -- NULL = pago en línea
  monto_recibido    NUMERIC(10, 2),                     -- efectivo: lo que entregó el cliente
  vuelto            NUMERIC(10, 2),
  fecha             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entidad, id_entidad)
);

-- ---------- CRM: trazabilidad y seguimiento ----------
-- Cada cambio de estado de un pasaje o una reserva: quién y cuándo (usuario_id NULL = el sistema)
CREATE TABLE estados_historial (
  id          SERIAL PRIMARY KEY,
  entidad     TEXT NOT NULL CHECK (entidad IN ('pasaje', 'reserva')),
  id_entidad  INTEGER NOT NULL,
  estado      TEXT NOT NULL,
  usuario_id  INTEGER REFERENCES usuarios (id),
  nota        TEXT CHECK (char_length(nota) <= 200),
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX estados_historial_entidad ON estados_historial (entidad, id_entidad, fecha);

-- ---------- Caja (ventanilla): apertura con fondo inicial y arqueo al cerrar ----------
CREATE TABLE cajas (
  id                 SERIAL PRIMARY KEY,
  cajero_id          INTEGER NOT NULL REFERENCES usuarios (id),
  apertura           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  monto_inicial      NUMERIC(10, 2) NOT NULL CHECK (monto_inicial >= 0),
  cierre             TIMESTAMPTZ,
  efectivo_esperado  NUMERIC(10, 2),
  efectivo_contado   NUMERIC(10, 2),
  diferencia         NUMERIC(10, 2),
  nota               TEXT CHECK (char_length(nota) <= 200),
  estado             TEXT NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'cerrada'))
);
-- Un cajero tiene como máximo una caja abierta
CREATE UNIQUE INDEX cajas_una_abierta ON cajas (cajero_id) WHERE estado = 'abierta';

CREATE TABLE notas_cliente (
  id          SERIAL PRIMARY KEY,
  id_cliente  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  id_autor    INTEGER NOT NULL REFERENCES usuarios (id),
  texto       TEXT NOT NULL CHECK (char_length(texto) BETWEEN 2 AND 500),
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Imágenes (fase 11): se guardan dentro de la base, ya achicadas en el navegador ----------
-- tipo 'perfil' -> usuarios.id · 'destino' -> rutas.id · 'escena' -> fotos de la página (aeropuerto, estacionamiento, paisajes…)
CREATE TABLE imagenes (
  tipo         TEXT NOT NULL CONSTRAINT imagenes_tipo_check CHECK (tipo IN ('perfil', 'destino', 'escena')),
  id_entidad   INTEGER NOT NULL,
  mime         TEXT NOT NULL CHECK (mime IN ('image/webp', 'image/jpeg', 'image/png')),
  datos        BYTEA NOT NULL CHECK (octet_length(datos) <= 307200),
  id_autor     INTEGER REFERENCES usuarios (id) ON DELETE SET NULL,
  credito      TEXT CHECK (char_length(credito) <= 300),  -- autor y licencia de las fotos de ejemplo
  actualizado  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tipo, id_entidad)
);

-- ---------- Fase 14: experiencia del cliente y administración ----------
CREATE TABLE cupones (
  codigo        TEXT PRIMARY KEY CHECK (codigo ~ '^[A-Z0-9-]{4,20}$'),
  descripcion   TEXT NOT NULL CHECK (char_length(descripcion) BETWEEN 3 AND 120),
  porcentaje    INTEGER NOT NULL CHECK (porcentaje BETWEEN 1 AND 50),
  vigente_hasta DATE NOT NULL,
  usos_max      INTEGER CHECK (usos_max > 0),            -- NULL = sin límite
  usos          INTEGER NOT NULL DEFAULT 0,
  id_usuario    INTEGER REFERENCES usuarios (id),        -- cupón personal (canje de puntos)
  activo        BOOLEAN NOT NULL DEFAULT TRUE,
  creado        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resenas (
  id          SERIAL PRIMARY KEY,
  id_pasaje   INTEGER NOT NULL UNIQUE REFERENCES compras_pasajes (id) ON DELETE CASCADE,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id),
  estrellas   INTEGER NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
  comentario  TEXT CHECK (char_length(comentario) <= 500),
  creado      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reembolsos (
  id          SERIAL PRIMARY KEY,
  entidad     TEXT NOT NULL CHECK (entidad IN ('pasaje', 'reserva')),
  id_entidad  INTEGER NOT NULL,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id),
  monto       NUMERIC(10, 2) NOT NULL CHECK (monto >= 0),
  motivo      TEXT NOT NULL,
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entidad, id_entidad)
);

-- Puntos de pasajero frecuente canjeados por un cupón personal
CREATE TABLE canjes (
  id          SERIAL PRIMARY KEY,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id),
  puntos      INTEGER NOT NULL CHECK (puntos > 0),
  cupon       TEXT NOT NULL REFERENCES cupones (codigo),
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Campañas del CRM: un mensaje + un cupón para un tipo de cliente
CREATE TABLE campanas (
  id          SERIAL PRIMARY KEY,
  nombre      TEXT NOT NULL CHECK (char_length(nombre) BETWEEN 3 AND 80),
  segmento    TEXT NOT NULL CHECK (segmento IN ('todos', 'frecuente', 'regular', 'nuevo', 'inactivo')),
  mensaje     TEXT NOT NULL CHECK (char_length(mensaje) BETWEEN 5 AND 300),
  cupon       TEXT REFERENCES cupones (codigo),
  id_autor    INTEGER NOT NULL REFERENCES usuarios (id),
  creado      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE campana_clientes (
  id_campana  INTEGER NOT NULL REFERENCES campanas (id) ON DELETE CASCADE,
  id_usuario  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  PRIMARY KEY (id_campana, id_usuario)
);
