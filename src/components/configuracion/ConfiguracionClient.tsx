'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Categoria, Marca, Proveedor, Unidad } from '@/types/database'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2 } from 'lucide-react'
import DeleteConfirm from '../maestro/DeleteConfirm'

interface ConfiguracionClientProps {
  categorias: Categoria[]
  marcas: Marca[]
  proveedores: Proveedor[]
  unidades: Unidad[]
}

// Generic catalog manager
function CatalogoSimple({
  titulo,
  items,
  onAdd,
  onDelete,
  renderRow,
  addForm,
}: {
  titulo: string
  items: { id: string; nombre: string }[]
  onAdd: (nombre: string) => Promise<void>
  onDelete: (id: string, nombre: string) => void
  renderRow?: (item: { id: string; nombre: string }) => React.ReactNode
  addForm?: React.ReactNode
}) {
  const [nombre, setNombre] = useState('')
  const [loading, setLoading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; nombre: string } | null>(null)

  async function handleAdd() {
    if (!nombre.trim()) return
    setLoading(true)
    await onAdd(nombre.trim())
    setNombre('')
    setLoading(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {addForm ?? (
          <>
            <Input
              placeholder={`Nuevo ${titulo.toLowerCase()}...`}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              className="max-w-xs"
            />
            <Button onClick={handleAdd} disabled={loading || !nombre.trim()} className="gap-2">
              <Plus className="h-4 w-4" />
              Agregar
            </Button>
          </>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Nombre</TableHead>
            {renderRow && <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Detalles</TableHead>}
            <TableHead className="w-16 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">Eliminar</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={renderRow ? 3 : 2} className="text-center text-gray-500 py-6">
                No hay {titulo.toLowerCase()} registrados
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.nombre}</TableCell>
                {renderRow && <TableCell>{renderRow(item)}</TableCell>}
                <TableCell className="text-center">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(item)}
                    className="hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <DeleteConfirm
        open={!!deleteTarget}
        nombre={deleteTarget?.nombre ?? ''}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id, deleteTarget.nombre)
            setDeleteTarget(null)
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default function ConfiguracionClient({
  categorias,
  marcas,
  proveedores,
  unidades,
}: ConfiguracionClientProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  // --- Proveedor form state ---
  const [provNombre, setProvNombre] = useState('')
  const [provContacto, setProvContacto] = useState('')
  const [provTelefono, setProvTelefono] = useState('')
  const [provEmail, setProvEmail] = useState('')

  // --- Unidad form state ---
  const [uniNombre, setUniNombre] = useState('')
  const [uniAbrev, setUniAbrev] = useState('')

  function refresh() {
    startTransition(() => router.refresh())
  }

  async function addCatalogo(table: string, payload: Record<string, string>, successMsg: string) {
    const supabase = createClient()
    const { error } = await supabase.from(table).insert(payload)
    if (error) {
      toast.error(error.message.includes('unique') ? 'Ese nombre ya existe.' : `Error al agregar.`)
      return
    }
    toast.success(successMsg)
    refresh()
  }

  async function deleteCatalogo(table: string, id: string, nombre: string) {
    const supabase = createClient()
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) {
      toast.error('No se puede eliminar porque está en uso.')
      return
    }
    toast.success(`"${nombre}" eliminado.`)
    refresh()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configuración</h1>
        <p className="text-muted-foreground text-sm mt-1">Administra los catálogos del sistema</p>
      </div>

      <Tabs defaultValue="categorias">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="categorias">Categorías</TabsTrigger>
          <TabsTrigger value="marcas">Marcas</TabsTrigger>
          <TabsTrigger value="proveedores">Proveedores</TabsTrigger>
          <TabsTrigger value="unidades">Unidades</TabsTrigger>
        </TabsList>

        <TabsContent value="categorias">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Categorías ({categorias.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <CatalogoSimple
                titulo="Categoría"
                items={categorias}
                onAdd={(nombre) => addCatalogo('categorias', { nombre }, `Categoría "${nombre}" creada.`)}
                onDelete={(id, nombre) => deleteCatalogo('categorias', id, nombre)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="marcas">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Marcas ({marcas.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <CatalogoSimple
                titulo="Marca"
                items={marcas}
                onAdd={(nombre) => addCatalogo('marcas', { nombre }, `Marca "${nombre}" creada.`)}
                onDelete={(id, nombre) => deleteCatalogo('marcas', id, nombre)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="proveedores">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Proveedores ({proveedores.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Formulario de proveedor con campos extra */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gray-50 rounded-xl">
                <div className="space-y-1">
                  <Label>Nombre *</Label>
                  <Input value={provNombre} onChange={(e) => setProvNombre(e.target.value)} placeholder="Nombre del proveedor" />
                </div>
                <div className="space-y-1">
                  <Label>Contacto</Label>
                  <Input value={provContacto} onChange={(e) => setProvContacto(e.target.value)} placeholder="Nombre del contacto" />
                </div>
                <div className="space-y-1">
                  <Label>Teléfono</Label>
                  <Input value={provTelefono} onChange={(e) => setProvTelefono(e.target.value)} placeholder="555-000-0000" />
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input type="email" value={provEmail} onChange={(e) => setProvEmail(e.target.value)} placeholder="proveedor@ejemplo.com" />
                </div>
                <div className="sm:col-span-2">
                  <Button
                    onClick={async () => {
                      if (!provNombre.trim()) return
                      const supabase = createClient()
                      const { error } = await supabase.from('proveedores').insert({
                        nombre: provNombre.trim(),
                        contacto: provContacto.trim() || null,
                        telefono: provTelefono.trim() || null,
                        email: provEmail.trim() || null,
                      })
                      if (error) {
                        toast.error(error.message.includes('unique') ? 'Ese proveedor ya existe.' : 'Error al agregar.')
                        return
                      }
                      toast.success(`Proveedor "${provNombre}" creado.`)
                      setProvNombre(''); setProvContacto(''); setProvTelefono(''); setProvEmail('')
                      refresh()
                    }}
                    className="gap-2 bg-gray-700 hover:bg-gray-800"
                    disabled={!provNombre.trim()}
                  >
                    <Plus className="h-4 w-4" />
                    Agregar proveedor
                  </Button>
                </div>
              </div>
              <Separator />
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Nombre</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead>Teléfono</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="w-16 text-center">Eliminar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {proveedores.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-gray-500 py-6">No hay proveedores registrados</TableCell>
                    </TableRow>
                  ) : (
                    proveedores.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.nombre}</TableCell>
                        <TableCell className="text-gray-500">{p.contacto ?? '—'}</TableCell>
                        <TableCell className="text-gray-500">{p.telefono ?? '—'}</TableCell>
                        <TableCell className="text-gray-500">{p.email ?? '—'}</TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="sm" variant="ghost"
                            onClick={() => deleteCatalogo('proveedores', p.id, p.nombre)}
                            className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="unidades">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Unidades ({unidades.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2 flex-wrap">
                <Input value={uniNombre} onChange={(e) => setUniNombre(e.target.value)} placeholder="Nombre (ej: Pieza)" className="max-w-[180px]" />
                <Input value={uniAbrev} onChange={(e) => setUniAbrev(e.target.value)} placeholder="Abrev. (ej: Pza)" className="max-w-[120px]" />
                <Button
                  onClick={async () => {
                    if (!uniNombre.trim() || !uniAbrev.trim()) return
                    const supabase = createClient()
                    const { error } = await supabase.from('unidades').insert({ nombre: uniNombre.trim(), abreviatura: uniAbrev.trim() })
                    if (error) {
                      toast.error(error.message.includes('unique') ? 'Esa unidad ya existe.' : 'Error al agregar.')
                      return
                    }
                    toast.success(`Unidad "${uniNombre}" creada.`)
                    setUniNombre(''); setUniAbrev('')
                    refresh()
                  }}
                  className="gap-2 bg-gray-700 hover:bg-gray-800"
                  disabled={!uniNombre.trim() || !uniAbrev.trim()}
                >
                  <Plus className="h-4 w-4" />
                  Agregar
                </Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Nombre</TableHead>
                    <TableHead>Abreviatura</TableHead>
                    <TableHead className="w-16 text-center">Eliminar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {unidades.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-6">No hay unidades registradas</TableCell>
                    </TableRow>
                  ) : (
                    unidades.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.nombre}</TableCell>
                        <TableCell className="text-gray-500">{u.abreviatura}</TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="sm" variant="ghost"
                            onClick={() => deleteCatalogo('unidades', u.id, u.nombre)}
                            className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
