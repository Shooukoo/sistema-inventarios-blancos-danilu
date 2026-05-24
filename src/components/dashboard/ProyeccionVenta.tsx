'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { TrendingUp, ArrowUpDown } from 'lucide-react'
import { ArticuloConCalculo } from '@/types/database'
import { formatCurrency } from '@/lib/utils'

interface ProyeccionVentaProps {
  articulos: ArticuloConCalculo[]
}

export default function ProyeccionVenta({ articulos }: ProyeccionVentaProps) {
  const [sortAsc, setSortAsc] = useState(false)

  const sorted = useMemo(() => {
    return [...articulos]
      .filter((a) => a.stock_actual > 0)
      .sort((a, b) =>
        sortAsc
          ? a.valor_venta_total - b.valor_venta_total
          : b.valor_venta_total - a.valor_venta_total
      )
  }, [articulos, sortAsc])

  const total = sorted.reduce((sum, a) => sum + a.valor_venta_total, 0)

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="h-4 w-4 text-primary" />
            Proyección de Venta
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortAsc((prev) => !prev)}
            className="gap-2"
          >
            <ArrowUpDown className="h-4 w-4" />
            {sortAsc ? 'Menor a mayor' : 'Mayor a menor'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">SKU</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descripción</TableHead>
                <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Actual</TableHead>
                <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Precio de Venta</TableHead>
                <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Proyectado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-mono text-sm">{a.sku}</TableCell>
                  <TableCell className="font-medium">{a.descripcion}</TableCell>
                  <TableCell className="text-right">{a.stock_actual}</TableCell>
                  <TableCell className="text-right">{formatCurrency(a.precio_venta)}</TableCell>
                  <TableCell className="text-right font-semibold text-primary">
                    {formatCurrency(a.valor_venta_total)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-accent font-semibold">
                <TableCell colSpan={4} className="text-right text-accent-foreground text-sm">
                  Total general
                </TableCell>
                <TableCell className="text-right text-primary font-bold text-base">
                  {formatCurrency(total)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
