import { FlaskConical, Loader2 } from 'lucide-react';
import type { WebhookSimulateOutcome } from '@/api/endpoints';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface WebhookSimulatorCardProps {
  busyOutcome: WebhookSimulateOutcome | null;
  onSimulate: (outcome: WebhookSimulateOutcome) => void;
}

export function WebhookSimulatorCard({
  busyOutcome,
  onSimulate,
}: WebhookSimulatorCardProps) {
  const isBusy = busyOutcome !== null;

  return (
    <Card className="border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <FlaskConical
              className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0"
              strokeWidth={1.5}
            />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">
                Simular retorno do gateway de pagamento
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Dispara um evento de webhook assinado com HMAC-SHA256 diretamente no backend para
                testar a atualização de status e liberação do acesso.
              </p>
            </div>
          </div>
          <Badge variant="neutral">Sandbox / Testes</Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="success"
            size="sm"
            disabled={isBusy}
            onClick={() => onSimulate('succeeded')}
          >
            {busyOutcome === 'succeeded' && (
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
            )}
            Aprovar pagamento
          </Button>

          <Button
            type="button"
            variant="destructiveOutline"
            size="sm"
            disabled={isBusy}
            onClick={() => onSimulate('failed')}
          >
            {busyOutcome === 'failed' && (
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
            )}
            Simular falha
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => onSimulate('canceled')}
          >
            {busyOutcome === 'canceled' && (
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
            )}
            Simular cancelamento
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
