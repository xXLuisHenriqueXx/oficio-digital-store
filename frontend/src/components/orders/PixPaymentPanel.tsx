import { QrCode } from 'lucide-react';
import type * as React from 'react';
import type { PixPaymentPayload } from '@/api/endpoints';
import { CopyableField } from '@/components/common/CopyableField';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatDateTime } from '@/utils/format';

interface PixPaymentPanelProps {
  payload: PixPaymentPayload;
  footer?: React.ReactNode;
}

export function PixPaymentPanel({ payload, footer }: PixPaymentPanelProps) {
  return (
    <Card>
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <QrCode className="w-5 h-5 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="text-base font-medium text-foreground">Pix copia-e-cola gerado</h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              Válido até {formatDateTime(payload.expiresAt)}
            </p>
          </div>
        </div>

        <CopyableField
          id="pix-copy-paste"
          label="Código Pix copia-e-cola"
          value={payload.pixCopyPaste}
          copyLabel="Copiar código"
          multiline
          buttonVariant="default"
        />

        {payload.instructions && (
          <p className="text-xs text-muted-foreground leading-relaxed">{payload.instructions}</p>
        )}

        {footer && (
          <>
            <Separator />
            <div>{footer}</div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
