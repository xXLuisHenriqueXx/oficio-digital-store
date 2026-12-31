import { AlertCircle, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '@/api/client';
import { downloadOrderDelivery, type OrderDetail } from '@/api/endpoints';
import { CopyableField } from '@/components/common/CopyableField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDateTime } from '@/utils/format';

interface DeliveryAccessCardProps {
  order: OrderDetail;
  paidAt?: string | null;
  onDownloaded?: () => Promise<void> | void;
}

export function DeliveryAccessCard({ order, paidAt, onDownloaded }: DeliveryAccessCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (order.status !== 'PAID' || !order.delivery) {
    return null;
  }

  const delivery = order.delivery;

  async function handleDownload() {
    if (downloading) return;
    setDownloadError(null);
    setDownloading(true);

    try {
      const { blob, filename } = await downloadOrderDelivery(order.code, delivery.deliveryToken);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      await onDownloaded?.();
    } catch (err) {
      setDownloadError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível baixar o comprovante de acesso agora.',
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className="border-green-200 bg-green-50/60">
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#16A34A] mt-0.5 shrink-0" strokeWidth={1.75} />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Acesso ao produto liberado</h2>
            <p className="text-sm text-muted-foreground">
              Pagamento confirmado{paidAt ? ` em ${formatDateTime(paidAt)}` : ''}. Baixe o
              comprovante ou copie seu token exclusivo abaixo.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 space-y-4">
          <CopyableField
            id="delivery-token"
            label="Token de acesso digital"
            value={delivery.deliveryToken}
            copyLabel="Copiar token"
            buttonVariant="outline"
          />

          {downloadError && (
            <Alert variant="destructive">
              <AlertCircle className="text-red-700" strokeWidth={1.5} />
              <AlertDescription>{downloadError}</AlertDescription>
            </Alert>
          )}

          <div>
            <Button type="button" variant="success" disabled={downloading} onClick={handleDownload}>
              {downloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                  Baixando arquivo...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" strokeWidth={1.5} />
                  Baixar comprovante e acesso (.txt)
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
