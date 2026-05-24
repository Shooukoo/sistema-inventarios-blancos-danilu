import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { Package, DollarSign, AlertTriangle, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatsCardsProps {
  totalArticulos: number
  valorTotalInventario: number
  valorTotalVenta: number
  cantidadAlertas: number
}

export default function StatsCards({
  totalArticulos,
  valorTotalInventario,
  valorTotalVenta,
  cantidadAlertas,
}: StatsCardsProps) {
  const stats = [
    {
      title: 'Total de Artículos',
      value: totalArticulos.toString(),
      description: 'Artículos en catálogo',
      icon: Package,
      iconColor: 'text-primary',
      bgColor: 'bg-primary/10',
      accentBorder: 'border-t-primary',
    },
    {
      title: 'Valor del Inventario',
      value: formatCurrency(valorTotalInventario),
      description: 'Costo total en stock',
      icon: DollarSign,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      accentBorder: 'border-t-emerald-500',
    },
    {
      title: 'Valor de Venta Total',
      value: formatCurrency(valorTotalVenta),
      description: 'Si se vende todo el stock',
      icon: TrendingUp,
      iconColor: 'text-violet-600',
      bgColor: 'bg-violet-50',
      accentBorder: 'border-t-violet-500',
    },
    {
      title: 'Alertas de Stock',
      value: cantidadAlertas.toString(),
      description: cantidadAlertas === 0 ? 'Sin alertas activas' : 'Artículos bajo o agotados',
      icon: AlertTriangle,
      iconColor: cantidadAlertas > 0 ? 'text-destructive' : 'text-muted-foreground/50',
      bgColor: cantidadAlertas > 0 ? 'bg-destructive/10' : 'bg-muted',
      accentBorder: cantidadAlertas > 0 ? 'border-t-destructive' : 'border-t-border',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <Card key={stat.title} className={cn('shadow-sm hover:shadow-md transition-shadow duration-200 border-t-2', stat.accentBorder)}>
            <CardHeader className="flex flex-row items-start justify-between pb-1 pt-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {stat.title}
              </CardTitle>
              <div className={cn('rounded-lg p-2 shrink-0', stat.bgColor)}>
                <Icon className={cn('h-4 w-4', stat.iconColor)} />
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="text-2xl font-bold tracking-tight text-foreground mt-1.5">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
