import { createClient } from '@/lib/supabase/server'
import EntradasClient from '@/components/entradas/EntradasClient'
import { ArticuloConCalculo, MovimientoConArticulo, Proveedor } from '@/types/database'

export default async function EntradasPage() {
  const supabase = await createClient()

  const [{ data: articulos }, { data: proveedores }, { data: movimientos }] = await Promise.all([
    supabase.from('vista_inventario').select('id, sku, descripcion, proveedor_id').order('descripcion'),
    supabase.from('proveedores').select('*').order('nombre'),
    supabase
      .from('movimientos')
      .select(`
        id, articulo_id, tipo, fecha, cantidad, costo_unitario, nota, proveedor_id, created_at,
        articulos!inner(sku, descripcion),
        proveedores(nombre)
      `)
      .eq('tipo', 'entrada')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const movimientosFormateados: MovimientoConArticulo[] = (movimientos ?? []).map((m: any) => ({
    ...m,
    articulo_sku: m.articulos?.sku ?? '',
    articulo_descripcion: m.articulos?.descripcion ?? '',
    proveedor_nombre: m.proveedores?.nombre ?? null,
  }))

  return (
    <EntradasClient
      articulos={(articulos ?? []) as unknown as ArticuloConCalculo[]}
      proveedores={(proveedores ?? []) as Proveedor[]}
      historial={movimientosFormateados}
    />
  )
}
