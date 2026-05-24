import { createClient } from '@/lib/supabase/server'
import CuentasClient from '@/components/cuentas/CuentasClient'
import { CuentaPorPagarConSaldo, Proveedor, Abono } from '@/types/database'

export default async function CuentasPage() {
  const supabase = await createClient()

  const [{ data: cuentas }, { data: proveedores }, { data: abonos }] = await Promise.all([
    supabase.from('vista_cuentas_por_pagar').select('*').order('created_at', { ascending: false }),
    supabase.from('proveedores').select('*').order('nombre'),
    supabase.from('abonos').select('*').order('created_at', { ascending: false }),
  ])

  return (
    <CuentasClient
      cuentas={(cuentas ?? []) as CuentaPorPagarConSaldo[]}
      proveedores={(proveedores ?? []) as Proveedor[]}
      abonos={(abonos ?? []) as Abono[]}
    />
  )
}
