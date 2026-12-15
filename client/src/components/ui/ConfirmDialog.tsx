import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';
import { Button } from './Button';
import { Input } from './Input';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  requiredTypedConfirmation?: string;
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = false,
  requiredTypedConfirmation,
  isLoading = false,
}) => {
  const [typed, setTyped] = useState('');
  const canConfirm = requiredTypedConfirmation ? typed === requiredTypedConfirmation : true;

  const handleConfirm = () => {
    if (canConfirm) {
      onConfirm();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {isDestructive && (
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
                <AlertTriangle className="size-5" aria-hidden="true" />
              </span>
            )}
            {title}
          </DialogTitle>
          <DialogDescription className="pt-1">{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 p-6 pt-4">
          {requiredTypedConfirmation && (
            <div>
              <p className="mb-2 text-sm font-medium">
                To confirm, type{' '}
                <span className="rounded bg-muted px-1 py-0.5 font-bold text-foreground">
                  {requiredTypedConfirmation}
                </span>{' '}
                below:
              </p>
              <Input
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder={requiredTypedConfirmation}
                aria-label={`Type ${requiredTypedConfirmation} to confirm`}
              />
            </div>
          )}
          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              {cancelText}
            </Button>
            <Button
              variant={isDestructive ? 'danger' : 'primary'}
              onClick={handleConfirm}
              disabled={!canConfirm || isLoading}
              isLoading={isLoading}
            >
              {confirmText}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
