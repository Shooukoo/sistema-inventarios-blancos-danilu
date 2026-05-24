'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { ArticuloConCalculo, MovimientoConArticulo, TIPO_SALIDA_LABELS, TipoSalida } from '@/types/database'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TrendingDown, AlertTriangle, XCircle } from 'lucide-react'

const schema = z.object({
  fecha: z.string().min(1, 'Requerido'),
  articulo_id: z.string().min(1, 'Selecciona un artículo'),
  tipo_salida: z.enum(['venta_directa', 'merma', 'ajuste', 'devolucion_proveedor']),
  cantidad: z.coerce.number().int().min(1, 'Mínimo 1'),
  precio_unitario: z.coerce.number().min(0, 'Mínimo 0'),
  cliente: z.string().optional(),
  nota: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface SalidasClientProps {
  articulos: ArticuloConCalculo[]
  historial: MovimientoConArticulo[]
}

export default function SalidasClient({ articulos, historial }: SalidasClientProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [articuloSeleccionado, setArticuloSeleccionado] = useState<ArticuloConCalculo | null>(null)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fecha: todayISO(),
      articulo_id: '',
      tipo_salida: 'venta_directa',
      cantidad: 1,
      precio_unitario: 0,
      cliente: '',
      nota: '',
    },
  })

  const cantidadWatch = form.watch('cantidad')

  const stockInsuficiente = articuloSeleccionado !== null && cantidadWatch > articuloSeleccionado.stock_actual
  const quedaraBajo =
    articuloSeleccionado !== null &&
    !stockInsuficiente &&
    articuloSeleccionado.stock_actual - cantidadWatch <= articuloSeleccionado.stock_minimo &&
    articuloSeleccionado.stock_actual - cantidadWatch > 0

  function onArticuloChange(id: string) {
    const art = articulos.find((a) => a.id === id) ?? null
    setArticuloSeleccionado(art)
    if (art?.precio_venta) form.setValue('precio_unitario', art.precio_venta)
  }

  async function onSubmit(data: FormData) {
    if (stockInsuficiente) {
      toast.error('No hay suficiente stock para registrar esta salida.')
      return
    }
    const supabase = createClient()
    const { error } = await supabase.from('movimientos').insert({
      articulo_id: data.articulo_id,
      tipo: 'salida',
      fecha: data.fecha,
      cantidad: data.cantidad,
      precio_unitario: data.precio_unitario,
      tipo_salida: data.tipo_salida,
      cliente: data.cliente?.trim() || null,
      nota: data.nota?.trim() || null,
    })
    if (error) {
      toast.error('Error al registrar la salida. Intenta de nuevo.')
      return
    }
    toast.success('Salida registrada correctamente.')
    form.reset({ fecha: todayISO(), articulo_id: '', tipo_salida: 'venta_directa', cantidad: 1, precio_unitario: 0, cliente: '', nota: '' })
    setArticuloSeleccionado(null)
    startTransition(() => router.refresh())
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Salidas / Ventas</h1>
        <p className="text-muted-foreground text-sm mt-1">Registra ventas y otros movimientos de salida</p>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="border-b border-border px-4 py-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <TrendingDown className="h-4 w-4 text-primary" />
            Registrar salida
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="fecha"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="articulo_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Artículo (SKU) *</FormLabel>
                      <Select
                        onValueChange={(v) => {
                          field.onChange(v)
                          onArticuloChange(v ?? '')
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar artículo..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {articulos.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.sku} — {a.descripcion} (stock: {a.stock_actual})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {articuloSeleccionado && (
                  <div className="flex items-end">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-gray-700">Stock disponible</p>
                      <p className={`text-2xl font-bold ${articuloSeleccionado.stock_actual <= articuloSeleccionado.stock_minimo ? 'text-red-600' : 'text-gray-900'}`}>
                        {articuloSeleccionado.stock_actual} pzas
                      </p>
                    </div>
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="tipo_salida"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de salida *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(TIPO_SALIDA_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cantidad"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cantidad *</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} className={stockInsuficiente ? 'border-red-500' : ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="precio_unitario"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Precio unitario ($) *</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cliente"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cliente</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre del cliente (opcional)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nota"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Nota</FormLabel>
                      <FormControl>
                        <Input placeholder="Observaciones opcionales..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {stockInsuficiente && (
                <Alert variant="destructive">
                  <XCircle className="h-5 w-5" />
                  <AlertDescription className="font-medium">
                    Stock insuficiente. Solo hay {articuloSeleccionado?.stock_actual} piezas disponibles. No se puede registrar esta salida.
                  </AlertDescription>
                </Alert>
              )}

              {quedaraBajo && (
                <Alert className="border-orange-400 bg-orange-50">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <AlertDescription className="text-orange-800 font-medium">
                    Advertencia: Al registrar esta salida, el stock quedará en{' '}
                    {articuloSeleccionado!.stock_actual - cantidadWatch} piezas, por debajo del mínimo ({articuloSeleccionado?.stock_minimo}). Puedes continuar.
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="lg"
                  disabled={form.formState.isSubmitting || stockInsuficiente}
                >
                  <TrendingDown className="h-4 w-4" />
                  {form.formState.isSubmitting ? 'Registrando...' : 'Registrar salida'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="border-b border-border px-4 py-4">
          <CardTitle className="text-sm font-semibold">Historial de salidas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fecha</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">SKU</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descripción</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tipo</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cantidad</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Precio Unit.</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cliente</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Nota</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historial.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-gray-500 py-8">
                      No hay salidas registradas
                    </TableCell>
                  </TableRow>
                ) : (
                  historial.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{formatDate(m.fecha)}</TableCell>
                      <TableCell className="font-mono text-sm">{m.articulo_sku}</TableCell>
                      <TableCell>{m.articulo_descripcion}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {m.tipo_salida ? TIPO_SALIDA_LABELS[m.tipo_salida as TipoSalida] : '—'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-red-700">
                        -{m.cantidad}
                      </TableCell>
                      <TableCell className="text-right">
                        {m.precio_unitario ? formatCurrency(m.precio_unitario) : '—'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {m.precio_unitario ? formatCurrency(m.precio_unitario * m.cantidad) : '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{m.cliente ?? '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{m.nota ?? '—'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
