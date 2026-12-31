import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';

interface CopyableFieldProps {
  id: string;
  label: string;
  value: string;
  copyLabel?: string;
  multiline?: boolean;
  buttonVariant?: 'default' | 'outline' | 'success';
}

export function CopyableField({
  id,
  label,
  value,
  copyLabel = 'Copiar',
  multiline = false,
  buttonVariant = 'outline',
}: CopyableFieldProps) {
  const { copied, error, copy } = useCopyToClipboard();

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground font-medium">
        {label}
      </Label>

      {multiline ? (
        <div className="space-y-2.5">
          <textarea
            id={id}
            readOnly
            rows={3}
            value={value}
            className="w-full rounded-md border border-border bg-[#F9FAFB] p-3 text-xs font-mono text-foreground resize-none"
          />
          <Button type="button" variant={buttonVariant} onClick={() => void copy(value)}>
            {copied ? (
              <>
                <Check className="w-4 h-4" strokeWidth={1.5} />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" strokeWidth={1.5} />
                {copyLabel}
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <Input
            id={id}
            type="text"
            readOnly
            value={value}
            className="flex-1 h-9 bg-[#F9FAFB] text-xs font-mono"
          />
          <Button
            type="button"
            variant={buttonVariant}
            size="sm"
            onClick={() => void copy(value)}
            className="shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={1.5} />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                {copyLabel}
              </>
            )}
          </Button>
        </div>
      )}

      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
