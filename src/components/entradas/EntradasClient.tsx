'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { ArticuloConCalculo, MovimientoConArticulo, Proveedor } from '@/types/database'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TrendingUp } from 'lucide-react'

const schema = z.object({
  fecha: z.string().min(1, 'Requerido'),
  articulo_id: z.string().min(1, 'Selecciona un artículo'),
  proveedor_id: z.string().optional(),
  cantidad: z.coerce.number().int().min(1, 'Mínimo 1'),
  costo_unitario: z.coerce.number().min(0, 'Mínimo 0'),
  nota: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface EntradasClientProps {
  articulos: ArticuloConCalculo[]
  proveedores: Proveedor[]
  historial: MovimientoConArticulo[]
}

export default function EntradasClient({ articulos, proveedores, historial }: EntradasClientProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [descripcion, setDescripcion] = useState('')

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fecha: todayISO(),
      articulo_id: '',
      proveedor_id: '',
      cantidad: 1,
      costo_unitario: 0,
      nota: '',
    },
  })

  function onArticuloChange(id: string) {
    const art = articulos.find((a) => a.id === id)
    setDescripcion(art?.descripcion ?? '')
    if (art?.costo_unitario) {
      form.setValue('costo_unitario', art.costo_unitario)
    }
    if (art?.proveedor_id) {
      form.setValue('proveedor_id', art.proveedor_id)
    }
  }

  async function onSubmit(data: FormData) {
    const supabase = createClient()
    const { error } = await supabase.from('movimientos').insert({
      articulo_id: data.articulo_id,
      tipo: 'entrada',
      fecha: data.fecha,
      cantidad: data.cantidad,
      costo_unitario: data.costo_unitario,
      proveedor_id: data.proveedor_id || null,
      nota: data.nota?.trim() || null,
    })
    if (error) {
      toast.error('Error al registrar la entrada. Intenta de nuevo.')
      return
    }
    toast.success('Entrada registrada correctamente.')
    form.reset({ fecha: todayISO(), articulo_id: '', proveedor_id: '', cantidad: 1, costo_unitario: 0, nota: '' })
    setDescripcion('')
    startTransition(() => router.refresh())
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Entradas / Compras</h1>
        <p className="text-muted-foreground text-sm mt-1">Registra el ingreso de mercancía al inventario</p>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="border-b border-border px-4 py-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="h-4 w-4 text-primary" />
            Registrar entrada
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
                              {a.sku} — {a.descripcion}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <Input value={descripcion} readOnly className="bg-gray-50 text-gray-500" placeholder="Se llena automáticamente" />
                </FormItem>

                <FormField
                  control={form.control}
                  name="proveedor_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Proveedor</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {proveedores.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.nombre}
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
                        <Input type="number" min="1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="costo_unitario"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Costo unitario ($) *</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nota"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2 lg:col-span-3">
                      <FormLabel>Nota</FormLabel>
                      <FormControl>
                        <Input placeholder="Observaciones opcionales..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="lg"
                  disabled={form.formState.isSubmitting}
                >
                  <TrendingUp className="h-4 w-4" />
                  {form.formState.isSubmitting ? 'Registrando...' : 'Registrar entrada'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Historial */}
      <Card className="shadow-sm">
        <CardHeader className="border-b border-border px-4 py-4">
          <CardTitle className="text-sm font-semibold">Historial de entradas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fecha</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">SKU</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descripción</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Proveedor</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cantidad</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Costo Unit.</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Nota</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historial.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-gray-500 py-8">
                      No hay entradas registradas
                    </TableCell>
                  </TableRow>
                ) : (
                  historial.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{formatDate(m.fecha)}</TableCell>
                      <TableCell className="font-mono text-sm">{m.articulo_sku}</TableCell>
                      <TableCell>{m.articulo_descripcion}</TableCell>
                      <TableCell className="text-gray-500">{m.proveedor_nombre ?? '—'}</TableCell>
                      <TableCell className="text-right font-semibold text-emerald-700">
                        +{m.cantidad}
                      </TableCell>
                      <TableCell className="text-right">
                        {m.costo_unitario ? formatCurrency(m.costo_unitario) : '—'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {m.costo_unitario ? formatCurrency(m.costo_unitario * m.cantidad) : '—'}
                      </TableCell>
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
