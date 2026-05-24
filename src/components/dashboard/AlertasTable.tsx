import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AlertTriangle } from 'lucide-react'
import { ArticuloConCalculo } from '@/types/database'
import { formatCurrency } from '@/lib/utils'

interface AlertasTableProps {
  articulos: ArticuloConCalculo[]
}

export default function AlertasTable({ articulos }: AlertasTableProps) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="border-b border-border px-4 py-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Alertas de Stock
          </CardTitle>
          {articulos.length > 0 && (
            <Badge variant="destructive" className="text-xs">
              {articulos.length} {articulos.length === 1 ? 'alerta' : 'alertas'}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {articulos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-muted p-4 mb-3">
              <AlertTriangle className="h-6 w-6 text-muted-foreground/50" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">Sin alertas de stock</p>
            <p className="text-xs text-muted-foreground/70 mt-1">Todos los artículos tienen stock óptimo</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">SKU</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descripción</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Categoría</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Actual</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Mínimo</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Costo Unitario</TableHead>
                  <TableHead className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {articulos.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-mono text-sm">{a.sku}</TableCell>
                    <TableCell className="font-medium">{a.descripcion}</TableCell>
                    <TableCell className="text-muted-foreground">{a.categoria ?? '—'}</TableCell>
                    <TableCell className="text-right font-semibold">{a.stock_actual}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{a.stock_minimo}</TableCell>
                    <TableCell className="text-right">{formatCurrency(a.costo_unitario)}</TableCell>
                    <TableCell className="text-center">
                      {a.estado === 'Agotado' ? (
                        <Badge variant="destructive">Agotado</Badge>
                      ) : (
                        <Badge variant="warning">Bajo</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
