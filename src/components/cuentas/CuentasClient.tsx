'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { CuentaPorPagarConSaldo, Proveedor, Abono, ESTADO_CUENTA_LABELS } from '@/types/database'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { CreditCard, Plus, DollarSign } from 'lucide-react'

// ----- Schemas -----
const cuentaSchema = z.object({
  proveedor_id: z.string().min(1, 'Requerido'),
  concepto: z.string().min(1, 'Requerido'),
  monto_total: z.coerce.number().min(0.01, 'Debe ser mayor a 0'),
  fecha_deuda: z.string().min(1, 'Requerido'),
  fecha_limite: z.string().optional(),
})

const abonoSchema = z.object({
  monto: z.coerce.number().min(0.01, 'Debe ser mayor a 0'),
  fecha: z.string().min(1, 'Requerido'),
  nota: z.string().optional(),
})

type CuentaFormData = z.infer<typeof cuentaSchema>
type AbonoFormData = z.infer<typeof abonoSchema>

interface CuentasClientProps {
  cuentas: CuentaPorPagarConSaldo[]
  proveedores: Proveedor[]
  abonos: Abono[]
}

function estadoBadge(estado: string) {
  if (estado === 'Pagado') return <Badge variant="success">Pagado</Badge>
  if (estado === 'Parcial') return <Badge variant="warning">Parcial</Badge>
  return <Badge variant="destructive">Pendiente</Badge>
}

export default function CuentasClient({ cuentas, proveedores, abonos }: CuentasClientProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [abonoTarget, setAbonoTarget] = useState<CuentaPorPagarConSaldo | null>(null)

  // Resumen por proveedor
  const resumenProveedores = proveedores
    .map((p) => {
      const cuentasProv = cuentas.filter((c) => c.proveedor_id === p.id && c.estado !== 'Pagado')
      const total = cuentasProv.reduce((sum, c) => sum + c.saldo_pendiente, 0)
      return { proveedor: p.nombre, total, cantidad: cuentasProv.length }
    })
    .filter((r) => r.total > 0)

  const totalAdeudado = cuentas.reduce((sum, c) => sum + Math.max(c.saldo_pendiente, 0), 0)

  // --- Formulario nueva cuenta ---
  const cuentaForm = useForm<CuentaFormData>({
    resolver: zodResolver(cuentaSchema),
    defaultValues: { proveedor_id: '', concepto: '', monto_total: 0, fecha_deuda: todayISO(), fecha_limite: '' },
  })

  async function onCuentaSubmit(data: CuentaFormData) {
    const supabase = createClient()
    const { error } = await supabase.from('cuentas_por_pagar').insert({
      proveedor_id: data.proveedor_id,
      concepto: data.concepto.trim(),
      monto_total: data.monto_total,
      fecha_deuda: data.fecha_deuda,
      fecha_limite: data.fecha_limite || null,
    })
    if (error) {
      toast.error('Error al registrar la cuenta. Intenta de nuevo.')
      return
    }
    toast.success('Cuenta por pagar registrada.')
    cuentaForm.reset({ proveedor_id: '', concepto: '', monto_total: 0, fecha_deuda: todayISO(), fecha_limite: '' })
    startTransition(() => router.refresh())
  }

  // --- Formulario abono ---
  const abonoForm = useForm<AbonoFormData>({
    resolver: zodResolver(abonoSchema),
    defaultValues: { monto: 0, fecha: todayISO(), nota: '' },
  })

  async function onAbonoSubmit(data: AbonoFormData) {
    if (!abonoTarget) return
    if (data.monto > abonoTarget.saldo_pendiente) {
      toast.error(`El abono no puede superar el saldo pendiente de ${formatCurrency(abonoTarget.saldo_pendiente)}.`)
      return
    }
    const supabase = createClient()
    const { error } = await supabase.from('abonos').insert({
      cuenta_id: abonoTarget.id,
      monto: data.monto,
      fecha: data.fecha,
      nota: data.nota?.trim() || null,
    })
    if (error) {
      toast.error('Error al registrar el abono.')
      return
    }
    toast.success(`Abono de ${formatCurrency(data.monto)} registrado.`)
    setAbonoTarget(null)
    abonoForm.reset({ monto: 0, fecha: todayISO(), nota: '' })
    startTransition(() => router.refresh())
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Cuentas por Pagar</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Total adeudado: <span className="font-bold text-destructive">{formatCurrency(totalAdeudado)}</span>
        </p>
      </div>

      {/* Resumen por proveedor */}
      {resumenProveedores.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {resumenProveedores.map((r) => (
            <Card key={r.proveedor} className="shadow-sm border-t-2 border-t-destructive">
              <CardContent className="pt-4">
                <p className="font-semibold text-foreground text-sm">{r.proveedor}</p>
                <p className="text-2xl font-bold text-destructive">{formatCurrency(r.total)}</p>
                <p className="text-xs text-muted-foreground mt-1">{r.cantidad} cuenta{r.cantidad !== 1 ? 's' : ''} pendiente{r.cantidad !== 1 ? 's' : ''}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Nueva cuenta */}
      <Card className="shadow-sm">
        <CardHeader className="border-b border-border px-4 py-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <CreditCard className="h-4 w-4 text-primary" />
            Registrar nueva deuda
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...cuentaForm}>
            <form onSubmit={cuentaForm.handleSubmit(onCuentaSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField
                  control={cuentaForm.control}
                  name="proveedor_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Proveedor *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {proveedores.map((p) => (
                            <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={cuentaForm.control}
                  name="concepto"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Concepto *</FormLabel>
                      <FormControl>
                        <Input placeholder="Descripción de la deuda" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={cuentaForm.control}
                  name="monto_total"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monto total ($) *</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" min="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={cuentaForm.control}
                  name="fecha_deuda"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha de la deuda *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={cuentaForm.control}
                  name="fecha_limite"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha límite de pago</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="lg" disabled={cuentaForm.formState.isSubmitting}>
                  <Plus className="h-4 w-4" />
                  {cuentaForm.formState.isSubmitting ? 'Registrando...' : 'Registrar deuda'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Tabla de cuentas */}
      <Card className="shadow-sm">
        <CardHeader className="border-b border-border px-4 py-4">
          <CardTitle className="text-sm font-semibold">Todas las cuentas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Proveedor</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Concepto</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pagado</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Saldo</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fecha Deuda</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fecha Límite</TableHead>
                  <TableHead className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estado</TableHead>
                  <TableHead className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cuentas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-gray-500 py-8">
                      No hay cuentas por pagar registradas
                    </TableCell>
                  </TableRow>
                ) : (
                  cuentas.map((c) => (
                    <TableRow key={c.id} className={c.estado === 'Pagado' ? 'opacity-60' : ''}>
                      <TableCell className="font-medium">{c.proveedor}</TableCell>
                      <TableCell>{c.concepto}</TableCell>
                      <TableCell className="text-right">{formatCurrency(c.monto_total)}</TableCell>
                      <TableCell className="text-right text-emerald-700">{formatCurrency(c.monto_pagado)}</TableCell>
                      <TableCell className="text-right font-bold text-destructive">
                        {formatCurrency(Math.max(c.saldo_pendiente, 0))}
                      </TableCell>
                      <TableCell>{formatDate(c.fecha_deuda)}</TableCell>
                      <TableCell>{c.fecha_limite ? formatDate(c.fecha_limite) : '—'}</TableCell>
                      <TableCell className="text-center">{estadoBadge(c.estado)}</TableCell>
                      <TableCell className="text-center">
                        {c.estado !== 'Pagado' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 text-green-700 border-green-300 hover:bg-green-50"
                            onClick={() => {
                              setAbonoTarget(c)
                              abonoForm.reset({ monto: 0, fecha: todayISO(), nota: '' })
                            }}
                          >
                            <DollarSign className="h-4 w-4" />
                            Abonar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modal de abono */}
      <Dialog open={!!abonoTarget} onOpenChange={() => setAbonoTarget(null)}>
        <DialogContent className="overflow-hidden p-0 gap-0 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar abono</DialogTitle>
            {abonoTarget && (
              <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                <p><span className="font-medium text-foreground">Proveedor:</span> {abonoTarget.proveedor}</p>
                <p><span className="font-medium text-foreground">Concepto:</span> {abonoTarget.concepto}</p>
                <p><span className="font-medium text-foreground">Saldo pendiente:</span>{' '}
                  <span className="font-bold text-destructive">{formatCurrency(abonoTarget.saldo_pendiente)}</span>
                </p>
              </div>
            )}
          </DialogHeader>
          <Form {...abonoForm}>
            <form onSubmit={abonoForm.handleSubmit(onAbonoSubmit)} className="px-5 py-4 space-y-4">
              <FormField
                control={abonoForm.control}
                name="monto"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monto del abono ($) *</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0.01" max={abonoTarget?.saldo_pendiente} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={abonoForm.control}
                name="fecha"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha del pago *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={abonoForm.control}
                name="nota"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nota</FormLabel>
                    <FormControl>
                      <Input placeholder="Referencia de pago (opcional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" size="lg" onClick={() => setAbonoTarget(null)}>
                Cancelar
              </Button>
              <Button type="submit" size="lg" disabled={abonoForm.formState.isSubmitting}>
                {abonoForm.formState.isSubmitting ? 'Guardando...' : 'Registrar abono'}
              </Button>
            </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
