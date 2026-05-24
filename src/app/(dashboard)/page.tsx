import { createClient } from '@/lib/supabase/server'
import StatsCards from '@/components/dashboard/StatsCards'
import AlertasTable from '@/components/dashboard/AlertasTable'
import ProyeccionVenta from '@/components/dashboard/ProyeccionVenta'
import { ArticuloConCalculo } from '@/types/database'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: articulos } = await supabase
    .from('vista_inventario')
    .select('*')
    .order('descripcion')

  const items = (articulos ?? []) as ArticuloConCalculo[]

  const totalArticulos = items.length
  const valorTotalInventario = items.reduce((sum, a) => sum + (a.valor_en_stock ?? 0), 0)
  const valorTotalVenta = items.reduce((sum, a) => sum + (a.valor_venta_total ?? 0), 0)
  const alertas = items.filter((a) => a.estado === 'Bajo' || a.estado === 'Agotado')

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {new Date().toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      <StatsCards
        totalArticulos={totalArticulos}
        valorTotalInventario={valorTotalInventario}
        valorTotalVenta={valorTotalVenta}
        cantidadAlertas={alertas.length}
      />

      <AlertasTable articulos={alertas} />

      <ProyeccionVenta articulos={items} />
    </div>
  )
}
