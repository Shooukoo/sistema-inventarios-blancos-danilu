import { createClient } from '@/lib/supabase/server'
import SalidasClient from '@/components/salidas/SalidasClient'
import { ArticuloConCalculo, MovimientoConArticulo } from '@/types/database'

export default async function SalidasPage() {
  const supabase = await createClient()

  const [{ data: articulos }, { data: movimientos }] = await Promise.all([
    supabase.from('vista_inventario').select('*').order('descripcion'),
    supabase
      .from('movimientos')
      .select(`
        id, articulo_id, tipo, fecha, cantidad, precio_unitario, tipo_salida, cliente, nota, created_at,
        articulos!inner(sku, descripcion)
      `)
      .eq('tipo', 'salida')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const movimientosFormateados: MovimientoConArticulo[] = (movimientos ?? []).map((m: any) => ({
    ...m,
    articulo_sku: m.articulos?.sku ?? '',
    articulo_descripcion: m.articulos?.descripcion ?? '',
    proveedor_nombre: null,
  }))

  return (
    <SalidasClient
      articulos={(articulos ?? []) as ArticuloConCalculo[]}
      historial={movimientosFormateados}
    />
  )
}
