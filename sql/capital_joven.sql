-- =====================================================================
--  capital_joven.sql — Esquema de base de datos
--  Capital Joven | ESCOM — IPN | Plan ISC 2020
--  Profesora: Sandra Luz Morales Guitrón
--  Autores: Daniel Solís Bustos · Diego Silva Vázquez
--
--  NOTA: La versión actual del proyecto usa localStorage del navegador
--  como almacenamiento. Este script define el esquema equivalente en
--  SQL (MySQL / MariaDB) para una futura migración a backend real
--  (Node.js + Express + MySQL o similar).
-- =====================================================================

CREATE DATABASE IF NOT EXISTS capital_joven
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE capital_joven;

-- -------------------------------------------------------------------
-- Tabla: usuarios
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  email        VARCHAR(255)    NOT NULL UNIQUE,
  password     VARCHAR(255)    NOT NULL COMMENT 'Hash bcrypt en producción',
  nombre       VARCHAR(100)    NOT NULL,
  apellidos    VARCHAR(150)    NOT NULL,
  nacimiento   DATE            NULL,
  universidad  VARCHAR(200)    NULL,
  telefono     CHAR(10)        NULL,
  foto_url     TEXT            NULL     COMMENT 'Base64 o URL de imagen',
  creado_en    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------
-- Tabla: categorias
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  usuario_id   INT UNSIGNED    NOT NULL,
  emoji        VARCHAR(10)     NOT NULL DEFAULT '📦',
  nombre       VARCHAR(100)    NOT NULL,
  descripcion  VARCHAR(255)    NULL,
  creado_en    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------------------
-- Tabla: transacciones
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transacciones (
  id           INT UNSIGNED       NOT NULL AUTO_INCREMENT,
  usuario_id   INT UNSIGNED       NOT NULL,
  tipo         ENUM('ingreso','gasto','reservado') NOT NULL,
  monto        DECIMAL(12,2)      NOT NULL,
  fecha        DATE               NOT NULL,
  descripcion  VARCHAR(255)       NOT NULL,
  categoria_id INT UNSIGNED       NULL     COMMENT 'NULL para ingresos/reservados',
  creado_en    DATETIME           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (usuario_id)   REFERENCES usuarios(id)    ON DELETE CASCADE,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id)  ON DELETE SET NULL
) ENGINE=InnoDB;

-- -------------------------------------------------------------------
-- Tabla: metas
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS metas (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  usuario_id   INT UNSIGNED    NOT NULL,
  emoji        VARCHAR(10)     NOT NULL DEFAULT '🎯',
  nombre       VARCHAR(150)    NOT NULL,
  total        DECIMAL(12,2)   NOT NULL,
  acumulado    DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  es_favorita  TINYINT(1)      NOT NULL DEFAULT 0,
  creado_en    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------------------
-- Vistas útiles
-- -------------------------------------------------------------------

-- Resumen financiero por usuario
CREATE OR REPLACE VIEW vista_resumen_usuario AS
SELECT
  u.id                                                     AS usuario_id,
  u.nombre,
  u.email,
  COALESCE(SUM(CASE WHEN t.tipo = 'ingreso'   THEN t.monto ELSE 0 END), 0) AS total_ingresos,
  COALESCE(SUM(CASE WHEN t.tipo = 'gasto'     THEN t.monto ELSE 0 END), 0) AS total_gastos,
  COALESCE(SUM(CASE WHEN t.tipo = 'reservado' THEN t.monto ELSE 0 END), 0) AS total_reservado,
  COALESCE(SUM(CASE WHEN t.tipo = 'ingreso'   THEN t.monto ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN t.tipo = 'gasto'     THEN t.monto ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN t.tipo = 'reservado' THEN t.monto ELSE 0 END), 0) AS saldo_disponible
FROM usuarios u
LEFT JOIN transacciones t ON t.usuario_id = u.id
GROUP BY u.id, u.nombre, u.email;

-- Gastos por categoría por usuario
CREATE OR REPLACE VIEW vista_gastos_por_categoria AS
SELECT
  t.usuario_id,
  c.nombre   AS categoria,
  c.emoji,
  SUM(t.monto)                                                AS total,
  ROUND(SUM(t.monto) * 100.0 / SUM(SUM(t.monto)) OVER
        (PARTITION BY t.usuario_id), 2)                       AS porcentaje
FROM transacciones t
JOIN categorias c ON c.id = t.categoria_id
WHERE t.tipo = 'gasto'
GROUP BY t.usuario_id, c.id, c.nombre, c.emoji;

-- -------------------------------------------------------------------
-- Datos de ejemplo (opcionales, comentar en producción)
-- -------------------------------------------------------------------

INSERT INTO usuarios (email, password, nombre, apellidos, nacimiento, universidad, telefono)
VALUES ('daniel@escom.ipn.mx', '$2b$10$EXAMPLE_HASH', 'Daniel', 'Solís Bustos', '2002-05-10', 'ESCOM — IPN', '5512345678');

SET @uid = LAST_INSERT_ID();

INSERT INTO categorias (usuario_id, emoji, nombre) VALUES
  (@uid, '🍔', 'Comida'),
  (@uid, '🚌', 'Transporte'),
  (@uid, '🎬', 'Entretenimiento'),
  (@uid, '🐾', 'Mascotas'),
  (@uid, '📚', 'Escuela');

INSERT INTO transacciones (usuario_id, tipo, monto, fecha, descripcion, categoria_id) VALUES
  (@uid, 'ingreso',   3000.00, '2026-02-20', 'Beca Mensual',   NULL),
  (@uid, 'ingreso',   3000.00, '2026-02-15', 'Pago Trabajo',   NULL),
  (@uid, 'gasto',      450.00, '2026-02-19', 'Cena',           1),
  (@uid, 'gasto',      380.00, '2026-02-14', 'Libros Uni',     5),
  (@uid, 'gasto',      120.00, '2026-02-12', 'Metro',          2),
  (@uid, 'gasto',      210.00, '2026-02-10', 'Comida rápida',  1);

INSERT INTO metas (usuario_id, emoji, nombre, total, acumulado, es_favorita) VALUES
  (@uid, '💻', 'Laptop',     27800.00, 22000.00, 1),
  (@uid, '🏖', 'Vacaciones', 10000.00,  1000.00, 0);
