'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  LayoutDashboard,
  Package,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Settings,
  LogOut,
  ShoppingBag,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/maestro', label: 'Inventario', icon: Package },
  { href: '/entradas', label: 'Entradas / Compras', icon: TrendingUp },
  { href: '/salidas', label: 'Salidas / Ventas', icon: TrendingDown },
  { href: '/cuentas', label: 'Cuentas por Pagar', icon: CreditCard },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
]

interface SidebarProps {
  onClose?: () => void
}

export default function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success('Sesión cerrada correctamente')
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="bg-primary rounded-xl p-2 shadow-sm shadow-primary/25">
            <ShoppingBag className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <p className="font-semibold text-sidebar-foreground leading-tight text-sm">Colchas Danilu</p>
            <p className="text-xs text-sidebar-foreground/50">Inventario</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-sidebar-accent lg:hidden"
            title="Cerrar panel de navegación"
            aria-label="Cerrar panel de navegación"
          >
            <X className="h-4 w-4 text-sidebar-foreground/60" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <p className="px-3 mb-2 mt-1 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">
          Navegación
        </p>
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all duration-100',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )}
            >
              <Icon
                className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-primary-foreground' : 'text-sidebar-foreground/50')}
              />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2.5 text-sidebar-foreground/60 hover:text-destructive hover:bg-destructive/10"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </Button>
      </div>
    </div>
  )
}
