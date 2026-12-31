import { AlertTriangle, Clock, Loader2, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState, type ReactNode } from 'react';
import type { PixPaymentPayload } from '@/api/endpoints';
import { CopyableField } from '@/components/common/CopyableField';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatDateTime } from '@/utils/format';

function getRemainingSeconds(expiresAt: string): number {
  const target = Date.parse(expiresAt);
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface PixPaymentPanelProps {
  payload: PixPaymentPayload;
  onGenerateNewCharge?: () => void;
  regenerating?: boolean;
  footer?: ReactNode;
}

export function PixPaymentPanel({
  payload,
  onGenerateNewCharge,
  regenerating = false,
  footer,
}: PixPaymentPanelProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingSeconds(payload.expiresAt),
  );

  useEffect(() => {
    setRemainingSeconds(getRemainingSeconds(payload.expiresAt));

    const timer = window.setInterval(() => {
      setRemainingSeconds(getRemainingSeconds(payload.expiresAt));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [payload.expiresAt]);

  const isExpired = remainingSeconds <= 0;

  return (
    <Card>
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <QrCode className="w-5 h-5 text-[#16A34A] mt-0.5 shrink-0" strokeWidth={1.5} />
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-foreground">Pagamento via Pix</h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                Expira em {formatDateTime(payload.expiresAt)}
              </p>
            </div>
          </div>

          {isExpired ? (
            <Badge variant="destructive">Expirado</Badge>
          ) : (
            <Badge variant="warning" className="tabular-nums">
              <Clock className="w-3 h-3" strokeWidth={1.5} />
              Válido por {formatCountdown(remainingSeconds)}
            </Badge>
          )}
        </div>

        {isExpired ? (
          <Alert variant="destructive">
            <AlertTriangle className="text-red-700" strokeWidth={1.5} />
            <div className="space-y-2.5">
              <AlertTitle>Cobrança Pix expirada</AlertTitle>
              <AlertDescription>
                O prazo de pagamento deste código terminou. Gere uma nova tentativa para concluir
                sua compra.
              </AlertDescription>
              {onGenerateNewCharge && (
                <Button
                  type="button"
                  size="sm"
                  disabled={regenerating}
                  onClick={onGenerateNewCharge}
                >
                  {regenerating && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
                  Gerar nova tentativa de pagamento
                </Button>
              )}
            </div>
          </Alert>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[184px_1fr] gap-5 items-start">
            <div className="rounded-lg border border-border bg-white p-3.5 flex flex-col items-center gap-2 justify-self-start">
              <QRCodeSVG
                value={payload.pixCopyPaste}
                size={152}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#111827"
                title="QR Code Pix"
              />
              <span className="text-[11px] text-muted-foreground">Escaneie no app do banco</span>
            </div>

            <div className="space-y-3 min-w-0">
              <CopyableField
                id="pix-copy-paste"
                label="Ou copie o código Pix copia-e-cola"
                value={payload.pixCopyPaste}
                copyLabel="Copiar código Pix"
                multiline
                buttonVariant="success"
              />

              {payload.instructions && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {payload.instructions}
                </p>
              )}
            </div>
          </div>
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
