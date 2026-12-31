import { Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface OrderLookupBarProps {
  onLookup: (code: string) => void;
}

export function OrderLookupBar({ onLookup }: OrderLookupBarProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();

    if (!normalized) {
      setError('Digite um código de pedido (ex.: OF-7K2M9P).');
      return;
    }

    setError(undefined);
    onLookup(normalized);
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-3 items-start">
          <div className="w-full flex-1">
            <FormField
              id="order-code-lookup"
              label="Consultar pedido por código"
              error={error}
            >
              {(a11y) => (
                <Input
                  {...a11y}
                  type="text"
                  placeholder="Ex.: OF-7K2M9P"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    if (error) setError(undefined);
                  }}
                  className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                />
              )}
            </FormField>
          </div>

          <Button type="submit" className="sm:mt-[22px] shrink-0">
            <Search className="w-4 h-4" strokeWidth={1.5} />
            Abrir pedido
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
