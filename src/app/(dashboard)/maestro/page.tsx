import { createClient } from '@/lib/supabase/server'
import InventarioClient from '@/components/maestro/InventarioClient'
import { ArticuloConCalculo, Categoria, Marca, Proveedor, Unidad } from '@/types/database'

export default async function MaestroPage() {
  const supabase = await createClient()

  const [{ data: articulos }, { data: categorias }, { data: marcas }, { data: proveedores }, { data: unidades }] =
    await Promise.all([
      supabase.from('vista_inventario').select('*').order('descripcion'),
      supabase.from('categorias').select('*').order('nombre'),
      supabase.from('marcas').select('*').order('nombre'),
      supabase.from('proveedores').select('*').order('nombre'),
      supabase.from('unidades').select('*').order('nombre'),
    ])

  return (
    <InventarioClient
      articulos={(articulos ?? []) as ArticuloConCalculo[]}
      categorias={(categorias ?? []) as Categoria[]}
      marcas={(marcas ?? []) as Marca[]}
      proveedores={(proveedores ?? []) as Proveedor[]}
      unidades={(unidades ?? []) as Unidad[]}
    />
  )
}
