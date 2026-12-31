import { FlaskConical, Loader2 } from 'lucide-react';
import type { WebhookSimulateOutcome } from '@/api/endpoints';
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
    <Card className="border-[#D4CFC4] bg-[#F5F3EE]">
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <FlaskConical className="w-5 h-5 text-foreground mt-0.5 shrink-0" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-foreground">
              Ambiente de Testes — Simular retorno do gateway
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Cada botão abaixo assina um evento com HMAC-SHA256 e executa o mesmo pipeline real de
              webhook e máquina de estados no backend.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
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
            className="border-[#D4CFC4]"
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
