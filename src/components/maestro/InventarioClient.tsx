'use client'

import { useState, useMemo, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { ArticuloConCalculo, Categoria, Marca, Proveedor, Unidad } from '@/types/database'
import { formatCurrency, formatPercent } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react'
import ArticuloModal from './ArticuloModal'
import DeleteConfirm from './DeleteConfirm'

interface InventarioClientProps {
  articulos: ArticuloConCalculo[]
  categorias: Categoria[]
  marcas: Marca[]
  proveedores: Proveedor[]
  unidades: Unidad[]
}

export default function InventarioClient({
  articulos,
  categorias,
  marcas,
  proveedores,
  unidades,
}: InventarioClientProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editArticulo, setEditArticulo] = useState<ArticuloConCalculo | null>(null)
  const [deleteArticulo, setDeleteArticulo] = useState<ArticuloConCalculo | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return articulos.filter(
      (a) =>
        a.sku.toLowerCase().includes(q) || a.descripcion.toLowerCase().includes(q)
    )
  }, [articulos, search])

  function handleAdd() {
    setEditArticulo(null)
    setModalOpen(true)
  }

  function handleEdit(a: ArticuloConCalculo) {
    setEditArticulo(a)
    setModalOpen(true)
  }

  async function handleDelete(a: ArticuloConCalculo) {
    const supabase = createClient()
    const { error } = await supabase.from('articulos').delete().eq('id', a.id)
    if (error) {
      toast.error('No se pudo eliminar el artículo. Verifique que no tenga movimientos registrados.')
    } else {
      toast.success(`Artículo "${a.descripcion}" eliminado.`)
      setDeleteArticulo(null)
      startTransition(() => router.refresh())
    }
  }

  function estadoBadge(estado: string) {
    if (estado === 'Agotado') return <Badge variant="destructive">Agotado</Badge>
    if (estado === 'Bajo') return <Badge variant="warning">Bajo</Badge>
    return <Badge variant="success">Óptimo</Badge>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Inventario</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{articulos.length} artículos registrados</p>
        </div>
        <Button size="lg" onClick={handleAdd} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          Agregar artículo
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar por SKU o descripción..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>{search ? 'No se encontraron resultados.' : 'No hay artículos registrados.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="w-28 text-xs font-semibold text-muted-foreground uppercase tracking-wider">SKU</TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descripción</TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Categoría</TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Marca</TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Proveedor</TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Unidad</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Costo</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Precio Venta</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Ini.</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Entradas</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Salidas</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Actual</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Mín.</TableHead>
                    <TableHead className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estado</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Valor en Stock</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Valor de Venta</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">% Margen</TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Observaciones</TableHead>
                    <TableHead className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono text-sm font-medium">{a.sku}</TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate" title={a.descripcion}>
                        {a.descripcion}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{a.categoria ?? '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{a.marca ?? '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{a.proveedor ?? '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{a.unidad_abreviatura ?? '—'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(a.costo_unitario)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(a.precio_venta)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{a.stock_inicial}</TableCell>
                      <TableCell className="text-right text-emerald-700">{a.entradas}</TableCell>
                      <TableCell className="text-right text-red-700">{a.salidas}</TableCell>
                      <TableCell className="text-right font-bold text-lg">{a.stock_actual}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{a.stock_minimo}</TableCell>
                      <TableCell className="text-center">{estadoBadge(a.estado)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(a.valor_en_stock)}</TableCell>
                      <TableCell className="text-right font-semibold text-primary">
                        {formatCurrency(a.valor_venta_total)}
                      </TableCell>
                      <TableCell className="text-right">{formatPercent(a.margen_porcentaje)}</TableCell>
                      <TableCell className="text-muted-foreground max-w-[150px] truncate" title={a.observaciones ?? ''}>
                        {a.observaciones ?? '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-center">
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => handleEdit(a)}
                            className="hover:bg-primary/10 hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => setDeleteArticulo(a)}
                            className="hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ArticuloModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        articulo={editArticulo}
        categorias={categorias}
        marcas={marcas}
        proveedores={proveedores}
        unidades={unidades}
        onSaved={() => {
          setModalOpen(false)
          startTransition(() => router.refresh())
        }}
      />

      <DeleteConfirm
        open={!!deleteArticulo}
        nombre={deleteArticulo?.descripcion ?? ''}
        onConfirm={() => deleteArticulo && handleDelete(deleteArticulo)}
        onCancel={() => setDeleteArticulo(null)}
      />
    </div>
  )
}
