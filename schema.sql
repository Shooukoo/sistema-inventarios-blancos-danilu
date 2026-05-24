-- ============================================================
-- BLANCOS DANILU — Schema de Base de Datos Supabase
-- Ejecutar completo en el SQL Editor de Supabase
-- ============================================================

-- ============================================================
-- EXTENSIONES
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLAS CATÁLOGO
-- ============================================================

CREATE TABLE IF NOT EXISTS categorias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marcas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proveedores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL UNIQUE,
  contacto TEXT,
  telefono TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS unidades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL UNIQUE,
  abreviatura TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLA PRINCIPAL — ARTÍCULOS
-- ============================================================

CREATE TABLE IF NOT EXISTS articulos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku TEXT NOT NULL UNIQUE,
  descripcion TEXT NOT NULL,
  categoria_id UUID REFERENCES categorias(id) ON DELETE SET NULL,
  marca_id UUID REFERENCES marcas(id) ON DELETE SET NULL,
  proveedor_id UUID REFERENCES proveedores(id) ON DELETE SET NULL,
  unidad_id UUID REFERENCES unidades(id) ON DELETE SET NULL,
  costo_unitario NUMERIC(12, 2) NOT NULL DEFAULT 0,
  precio_venta NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock_inicial INTEGER NOT NULL DEFAULT 0,
  stock_minimo INTEGER NOT NULL DEFAULT 0,
  observaciones TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- FIX SEGURIDAD: search_path fijo para evitar inyección de search path
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = '';

CREATE TRIGGER articulos_updated_at
  BEFORE UPDATE ON articulos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- TABLA MOVIMIENTOS (entradas y salidas unificadas)
-- ============================================================

CREATE TABLE IF NOT EXISTS movimientos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  articulo_id UUID NOT NULL REFERENCES articulos(id) ON DELETE RESTRICT,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida')),
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  costo_unitario NUMERIC(12, 2),
  precio_unitario NUMERIC(12, 2),
  tipo_salida TEXT CHECK (tipo_salida IN ('venta_directa', 'merma', 'ajuste', 'devolucion_proveedor')),
  proveedor_id UUID REFERENCES proveedores(id) ON DELETE SET NULL,
  cliente TEXT,
  nota TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CUENTAS POR PAGAR
-- ============================================================

CREATE TABLE IF NOT EXISTS cuentas_por_pagar (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proveedor_id UUID NOT NULL REFERENCES proveedores(id) ON DELETE RESTRICT,
  concepto TEXT NOT NULL,
  monto_total NUMERIC(12, 2) NOT NULL CHECK (monto_total > 0),
  fecha_deuda DATE NOT NULL DEFAULT CURRENT_DATE,
  fecha_limite DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS abonos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cuenta_id UUID NOT NULL REFERENCES cuentas_por_pagar(id) ON DELETE CASCADE,
  monto NUMERIC(12, 2) NOT NULL CHECK (monto > 0),
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  nota TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ÍNDICES
-- FIX PERFORMANCE: índices en FK no indexadas automáticamente por PG
-- ELIMINADOS: idx_articulos_sku (duplica el índice del UNIQUE),
--             idx_articulos_descripcion (baja selectividad, no usado),
--             idx_movimientos_tipo (baja cardinalidad: solo 2 valores)
-- ============================================================

-- FK de articulos (PG no indexa FK automáticamente)
CREATE INDEX IF NOT EXISTS idx_articulos_categoria_id ON articulos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_articulos_marca_id ON articulos(marca_id);
CREATE INDEX IF NOT EXISTS idx_articulos_proveedor_id ON articulos(proveedor_id);
CREATE INDEX IF NOT EXISTS idx_articulos_unidad_id ON articulos(unidad_id);

-- FK e índices de movimientos
CREATE INDEX IF NOT EXISTS idx_movimientos_articulo_id ON movimientos(articulo_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_proveedor_id ON movimientos(proveedor_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_fecha ON movimientos(fecha);

-- FK de abonos y cuentas
CREATE INDEX IF NOT EXISTS idx_abonos_cuenta_id ON abonos(cuenta_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_proveedor_id ON cuentas_por_pagar(proveedor_id);

-- ============================================================
-- VISTA: INVENTARIO CON COLUMNAS CALCULADAS
-- FIX SEGURIDAD: security_invoker=true para que la vista respete
-- el RLS del usuario que la consulta (no el del creador)
-- ============================================================

CREATE OR REPLACE VIEW vista_inventario
WITH (security_invoker = true)
AS
SELECT
  a.id,
  a.sku,
  a.descripcion,
  c.nombre AS categoria,
  m.nombre AS marca,
  p.nombre AS proveedor,
  u.nombre AS unidad,
  u.abreviatura AS unidad_abreviatura,
  a.costo_unitario,
  a.precio_venta,
  a.stock_inicial,
  a.stock_minimo,
  a.observaciones,
  a.created_at,
  a.updated_at,
  a.categoria_id,
  a.marca_id,
  a.proveedor_id,
  a.unidad_id,
  COALESCE(SUM(CASE WHEN mv.tipo = 'entrada' THEN mv.cantidad ELSE 0 END), 0) AS entradas,
  COALESCE(SUM(CASE WHEN mv.tipo = 'salida' THEN mv.cantidad ELSE 0 END), 0) AS salidas,
  a.stock_inicial + COALESCE(SUM(CASE WHEN mv.tipo = 'entrada' THEN mv.cantidad ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN mv.tipo = 'salida' THEN mv.cantidad ELSE 0 END), 0) AS stock_actual,
  CASE
    WHEN (a.stock_inicial + COALESCE(SUM(CASE WHEN mv.tipo = 'entrada' THEN mv.cantidad ELSE 0 END), 0)
          - COALESCE(SUM(CASE WHEN mv.tipo = 'salida' THEN mv.cantidad ELSE 0 END), 0)) <= 0 THEN 'Agotado'
    WHEN (a.stock_inicial + COALESCE(SUM(CASE WHEN mv.tipo = 'entrada' THEN mv.cantidad ELSE 0 END), 0)
          - COALESCE(SUM(CASE WHEN mv.tipo = 'salida' THEN mv.cantidad ELSE 0 END), 0)) <= a.stock_minimo THEN 'Bajo'
    ELSE 'Óptimo'
  END AS estado,
  (a.stock_inicial + COALESCE(SUM(CASE WHEN mv.tipo = 'entrada' THEN mv.cantidad ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN mv.tipo = 'salida' THEN mv.cantidad ELSE 0 END), 0)) * a.costo_unitario AS valor_en_stock,
  (a.stock_inicial + COALESCE(SUM(CASE WHEN mv.tipo = 'entrada' THEN mv.cantidad ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN mv.tipo = 'salida' THEN mv.cantidad ELSE 0 END), 0)) * a.precio_venta AS valor_venta_total,
  CASE
    WHEN a.costo_unitario > 0 THEN ROUND(((a.precio_venta - a.costo_unitario) / a.costo_unitario * 100)::NUMERIC, 2)
    ELSE 0
  END AS margen_porcentaje
FROM articulos a
LEFT JOIN categorias c ON a.categoria_id = c.id
LEFT JOIN marcas m ON a.marca_id = m.id
LEFT JOIN proveedores p ON a.proveedor_id = p.id
LEFT JOIN unidades u ON a.unidad_id = u.id
LEFT JOIN movimientos mv ON a.id = mv.articulo_id
GROUP BY a.id, c.nombre, m.nombre, p.nombre, u.nombre, u.abreviatura;

-- ============================================================
-- VISTA: CUENTAS POR PAGAR CON SALDO
-- FIX SEGURIDAD: security_invoker=true
-- ============================================================

CREATE OR REPLACE VIEW vista_cuentas_por_pagar
WITH (security_invoker = true)
AS
SELECT
  cpp.id,
  cpp.proveedor_id,
  p.nombre AS proveedor,
  cpp.concepto,
  cpp.monto_total,
  COALESCE(SUM(ab.monto), 0) AS monto_pagado,
  cpp.monto_total - COALESCE(SUM(ab.monto), 0) AS saldo_pendiente,
  cpp.fecha_deuda,
  cpp.fecha_limite,
  cpp.created_at,
  CASE
    WHEN COALESCE(SUM(ab.monto), 0) >= cpp.monto_total THEN 'Pagado'
    WHEN COALESCE(SUM(ab.monto), 0) > 0 THEN 'Parcial'
    ELSE 'Pendiente'
  END AS estado
FROM cuentas_por_pagar cpp
LEFT JOIN proveedores p ON cpp.proveedor_id = p.id
LEFT JOIN abonos ab ON cpp.id = ab.cuenta_id
GROUP BY cpp.id, p.nombre;

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE marcas ENABLE ROW LEVEL SECURITY;
ALTER TABLE proveedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE unidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE articulos ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuentas_por_pagar ENABLE ROW LEVEL SECURITY;
ALTER TABLE abonos ENABLE ROW LEVEL SECURITY;

-- Políticas: solo usuarios autenticados tienen acceso (app single-tenant)
-- USING (true) es intencional: no hay datos multi-usuario que separar

CREATE POLICY "Usuarios autenticados - categorias" ON categorias
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - marcas" ON marcas
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - proveedores" ON proveedores
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - unidades" ON unidades
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - articulos" ON articulos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - movimientos" ON movimientos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - cuentas_por_pagar" ON cuentas_por_pagar
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Usuarios autenticados - abonos" ON abonos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- DATOS INICIALES (catálogos base)
-- ============================================================

INSERT INTO categorias (nombre) VALUES
  ('Sábanas'),
  ('Colchas'),
  ('Almohadas'),
  ('Cobertores'),
  ('Fundas'),
  ('Toallas'),
  ('Edredones'),
  ('Protectores de colchón')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO unidades (nombre, abreviatura) VALUES
  ('Pieza', 'Pza'),
  ('Juego', 'Jgo'),
  ('Par', 'Par'),
  ('Caja', 'Cja'),
  ('Paquete', 'Paq')
ON CONFLICT (nombre) DO NOTHING;
