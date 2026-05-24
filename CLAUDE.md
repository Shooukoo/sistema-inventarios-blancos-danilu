# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Start dev server at localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
```

## Architecture

**Next.js 16 + React 19 + Supabase** inventory management system for a bedding/blankets business (Blancos Danilu). Single-tenant app — all authenticated users share the same data.

### Routing

- `src/app/login/` — public auth page (client component)
- `src/app/(dashboard)/` — protected layout group with sidebar nav
  - `/` — dashboard with KPI cards and alerts
  - `/maestro` — article master list (CRUD)
  - `/entradas` — stock entries
  - `/salidas` — stock exits
  - `/cuentas` — accounts payable
  - `/configuracion` — catalog management (categories, brands, suppliers, units)

Auth guard lives in `src/proxy.ts` (used as Next.js middleware). It redirects unauthenticated users to `/login` and authenticated users away from `/login`.

### Data layer

- **`src/lib/supabase/client.ts`** — browser client (for Client Components)
- **`src/lib/supabase/server.ts`** — server client with cookie forwarding (for Server Components and Server Actions)
- **`src/types/database.ts`** — all TypeScript interfaces matching the DB schema

Dashboard page (`src/app/(dashboard)/page.tsx`) is a **Server Component** that fetches from `vista_inventario` directly. Most interactive pages delegate to a `*Client.tsx` component that handles client-side state.

### Database (Supabase / PostgreSQL)

Schema is in `schema.sql`. Key tables: `articulos`, `movimientos`, `cuentas_por_pagar`, `abonos`, plus catalog tables (`categorias`, `marcas`, `proveedores`, `unidades`).

Two computed views:
- `vista_inventario` — joins articulos with movimientos to compute `stock_actual`, `estado` (Óptimo/Bajo/Agotado), `valor_en_stock`, `margen_porcentaje`
- `vista_cuentas_por_pagar` — joins cuentas with abonos to compute `saldo_pendiente` and `estado` (Pendiente/Parcial/Pagado)

Both views use `security_invoker = true` so RLS applies per-user. RLS policies allow all authenticated users full access (single-tenant design).

### UI components

`src/components/ui/` — shadcn/ui components (do not edit manually; use `npx shadcn add <component>`).

Feature components are organized by section: `dashboard/`, `maestro/`, `entradas/`, `salidas/`, `cuentas/`, `configuracion/`, `layout/`.

### Environment variables required

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## Skills disponibles

Invoca estas skills con su slash command en el prompt:

| Skill | Comando | Descripción |
|---|---|---|
| find-skills | `/find-skills` | Descubre e instala nuevas skills del ecosistema |
| ui-ux-pro-max | `/ui-ux-pro-max` | Diseño UI/UX con 50+ estilos, paletas de color y guías |
| brainstorming | `/brainstorming` | Explora requerimientos y diseño antes de implementar |
| writing-plans | `/writing-plans` | Crea planes de implementación detallados antes de tocar código |
| executing-plans | `/executing-plans` | Carga y ejecuta planes con checkpoints de revisión |
| subagent-driven-development | `/subagent-driven-development` | Implementa planes despachando subagentes con revisión en dos etapas |
| systematic-debugging | `/systematic-debugging` | Investiga causa raíz sistemáticamente antes de proponer un fix |
| using-git-worktrees | `/using-git-worktrees` | Asegura workspaces aislados via git worktree antes de trabajar |
| finishing-a-development-branch | `/finishing-a-development-branch` | Guía el cierre de una rama: merge, PR o limpieza |
| verification-before-completion | `/verification-before-completion` | Exige correr verificaciones antes de declarar el trabajo terminado |
