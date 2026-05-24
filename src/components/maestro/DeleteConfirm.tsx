import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

interface DeleteConfirmProps {
  open: boolean
  nombre: string
  onConfirm: () => void
  onCancel: () => void
}

export default function DeleteConfirm({ open, nombre, onConfirm, onCancel }: DeleteConfirmProps) {
  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Eliminar artículo
          </DialogTitle>
          <DialogDescription className="text-base mt-2">
            ¿Estás seguro de que deseas eliminar{' '}
            <span className="font-semibold text-gray-900">&ldquo;{nombre}&rdquo;</span>? Esta acción
            no se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="destructive" size="lg" onClick={onConfirm}>
            Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
