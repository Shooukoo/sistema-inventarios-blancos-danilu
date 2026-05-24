export type TipoMovimiento = 'entrada' | 'salida'
export type TipoSalida = 'venta_directa' | 'merma' | 'ajuste' | 'devolucion_proveedor'
export type EstadoArticulo = 'Óptimo' | 'Bajo' | 'Agotado'
export type EstadoCuenta = 'Pendiente' | 'Parcial' | 'Pagado'

export interface Categoria {
  id: string
  nombre: string
  created_at: string
}

export interface Marca {
  id: string
  nombre: string
  created_at: string
}

export interface Proveedor {
  id: string
  nombre: string
  contacto: string | null
  telefono: string | null
  email: string | null
  created_at: string
}

export interface Unidad {
  id: string
  nombre: string
  abreviatura: string
  created_at: string
}

export interface Articulo {
  id: string
  sku: string
  descripcion: string
  categoria_id: string | null
  marca_id: string | null
  proveedor_id: string | null
  unidad_id: string | null
  costo_unitario: number
  precio_venta: number
  stock_inicial: number
  stock_minimo: number
  observaciones: string | null
  created_at: string
  updated_at: string
}

export interface ArticuloConCalculo extends Articulo {
  categoria: string | null
  marca: string | null
  proveedor: string | null
  unidad: string | null
  unidad_abreviatura: string | null
  entradas: number
  salidas: number
  stock_actual: number
  estado: EstadoArticulo
  valor_en_stock: number
  valor_venta_total: number
  margen_porcentaje: number
}

export interface Movimiento {
  id: string
  articulo_id: string
  tipo: TipoMovimiento
  fecha: string
  cantidad: number
  costo_unitario: number | null
  precio_unitario: number | null
  tipo_salida: TipoSalida | null
  proveedor_id: string | null
  cliente: string | null
  nota: string | null
  created_at: string
}

export interface MovimientoConArticulo extends Movimiento {
  articulo_sku: string
  articulo_descripcion: string
  proveedor_nombre: string | null
}

export interface CuentaPorPagar {
  id: string
  proveedor_id: string
  concepto: string
  monto_total: number
  fecha_deuda: string
  fecha_limite: string | null
  created_at: string
}

export interface CuentaPorPagarConSaldo extends CuentaPorPagar {
  proveedor: string
  monto_pagado: number
  saldo_pendiente: number
  estado: EstadoCuenta
}

export interface Abono {
  id: string
  cuenta_id: string
  monto: number
  fecha: string
  nota: string | null
  created_at: string
}

// Tipos para formularios
export interface ArticuloFormData {
  sku: string
  descripcion: string
  categoria_id: string
  marca_id: string
  proveedor_id: string
  unidad_id: string
  costo_unitario: number
  precio_venta: number
  stock_inicial: number
  stock_minimo: number
  observaciones: string
}

export interface EntradaFormData {
  fecha: string
  articulo_id: string
  proveedor_id: string
  cantidad: number
  costo_unitario: number
  nota: string
}

export interface SalidaFormData {
  fecha: string
  articulo_id: string
  tipo_salida: TipoSalida
  cantidad: number
  precio_unitario: number
  cliente: string
  nota: string
}

export interface CuentaFormData {
  proveedor_id: string
  concepto: string
  monto_total: number
  fecha_deuda: string
  fecha_limite: string
}

export interface AbonoFormData {
  monto: number
  fecha: string
  nota: string
}

// Opciones de select para formularios
export const TIPO_SALIDA_LABELS: Record<TipoSalida, string> = {
  venta_directa: 'Venta directa',
  merma: 'Merma',
  ajuste: 'Ajuste',
  devolucion_proveedor: 'Devolución a proveedor',
}

export const ESTADO_CUENTA_LABELS: Record<EstadoCuenta, string> = {
  Pendiente: 'Pendiente',
  Parcial: 'Parcial',
  Pagado: 'Pagado',
}
