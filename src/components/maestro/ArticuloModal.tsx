'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { ArticuloConCalculo, Categoria, Marca, Proveedor, Unidad } from '@/types/database'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const schema = z.object({
  sku: z.string().min(1, 'El SKU es requerido'),
  descripcion: z.string().min(1, 'La descripción es requerida'),
  categoria_id: z.string().optional(),
  marca_id: z.string().optional(),
  proveedor_id: z.string().optional(),
  unidad_id: z.string().optional(),
  costo_unitario: z.coerce.number().min(0, 'Debe ser mayor o igual a 0'),
  precio_venta: z.coerce.number().min(0, 'Debe ser mayor o igual a 0'),
  stock_inicial: z.coerce.number().int().min(0, 'Debe ser mayor o igual a 0'),
  stock_minimo: z.coerce.number().int().min(0, 'Debe ser mayor o igual a 0'),
  observaciones: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface ArticuloModalProps {
  open: boolean
  onClose: () => void
  articulo: ArticuloConCalculo | null
  categorias: Categoria[]
  marcas: Marca[]
  proveedores: Proveedor[]
  unidades: Unidad[]
  onSaved: () => void
}

export default function ArticuloModal({
  open,
  onClose,
  articulo,
  categorias,
  marcas,
  proveedores,
  unidades,
  onSaved,
}: ArticuloModalProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: '',
      descripcion: '',
      categoria_id: '',
      marca_id: '',
      proveedor_id: '',
      unidad_id: '',
      costo_unitario: 0,
      precio_venta: 0,
      stock_inicial: 0,
      stock_minimo: 0,
      observaciones: '',
    },
  })

  useEffect(() => {
    if (articulo) {
      form.reset({
        sku: articulo.sku,
        descripcion: articulo.descripcion,
        categoria_id: articulo.categoria_id ?? '',
        marca_id: articulo.marca_id ?? '',
        proveedor_id: articulo.proveedor_id ?? '',
        unidad_id: articulo.unidad_id ?? '',
        costo_unitario: articulo.costo_unitario,
        precio_venta: articulo.precio_venta,
        stock_inicial: articulo.stock_inicial,
        stock_minimo: articulo.stock_minimo,
        observaciones: articulo.observaciones ?? '',
      })
    } else {
      form.reset({
        sku: '',
        descripcion: '',
        categoria_id: '',
        marca_id: '',
        proveedor_id: '',
        unidad_id: '',
        costo_unitario: 0,
        precio_venta: 0,
        stock_inicial: 0,
        stock_minimo: 0,
        observaciones: '',
      })
    }
  }, [articulo, form, open])

  async function onSubmit(data: FormData) {
    const supabase = createClient()
    const payload = {
      sku: data.sku.trim().toUpperCase(),
      descripcion: data.descripcion.trim(),
      categoria_id: data.categoria_id || null,
      marca_id: data.marca_id || null,
      proveedor_id: data.proveedor_id || null,
      unidad_id: data.unidad_id || null,
      costo_unitario: data.costo_unitario,
      precio_venta: data.precio_venta,
      stock_inicial: data.stock_inicial,
      stock_minimo: data.stock_minimo,
      observaciones: data.observaciones?.trim() || null,
    }

    if (articulo) {
      const { error } = await supabase.from('articulos').update(payload).eq('id', articulo.id)
      if (error) {
        toast.error(error.message.includes('unique') ? 'Ese SKU ya existe.' : 'Error al actualizar el artículo.')
        return
      }
      toast.success('Artículo actualizado correctamente.')
    } else {
      const { error } = await supabase.from('articulos').insert(payload)
      if (error) {
        toast.error(error.message.includes('unique') ? 'Ese SKU ya existe.' : 'Error al crear el artículo.')
        return
      }
      toast.success('Artículo creado correctamente.')
    }
    onSaved()
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="overflow-hidden p-0 gap-0">
        <DialogHeader>
          <DialogTitle>{articulo ? 'Editar artículo' : 'Nuevo artículo'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="overflow-y-auto max-h-[calc(85vh-130px)] px-5 py-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU *</FormLabel>
                    <FormControl>
                      <Input placeholder="BL-001" {...field} className="uppercase" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="descripcion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción *</FormLabel>
                    <FormControl>
                      <Input placeholder="Sábana King Size blanca" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoria_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categorias.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.nombre}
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
                name="marca_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Marca</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {marcas.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.nombre}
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
                name="unidad_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidad</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {unidades.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.nombre} ({u.abreviatura})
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
                name="precio_venta"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Precio de venta ($) *</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="stock_inicial"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock inicial *</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="stock_minimo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock mínimo *</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="observaciones"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observaciones</FormLabel>
                  <FormControl>
                    <Input placeholder="Notas adicionales (opcional)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" size="lg" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting
                  ? 'Guardando...'
                  : articulo
                  ? 'Guardar cambios'
                  : 'Crear artículo'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
