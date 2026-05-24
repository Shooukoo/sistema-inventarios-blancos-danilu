import { createClient } from '@/lib/supabase/server'
import ConfiguracionClient from '@/components/configuracion/ConfiguracionClient'
import { Categoria, Marca, Proveedor, Unidad } from '@/types/database'

export default async function ConfiguracionPage() {
  const supabase = await createClient()

  const [{ data: categorias }, { data: marcas }, { data: proveedores }, { data: unidades }] =
    await Promise.all([
      supabase.from('categorias').select('*').order('nombre'),
      supabase.from('marcas').select('*').order('nombre'),
      supabase.from('proveedores').select('*').order('nombre'),
      supabase.from('unidades').select('*').order('nombre'),
    ])

  return (
    <ConfiguracionClient
      categorias={(categorias ?? []) as Categoria[]}
      marcas={(marcas ?? []) as Marca[]}
      proveedores={(proveedores ?? []) as Proveedor[]}
      unidades={(unidades ?? []) as Unidad[]}
    />
  )
}
