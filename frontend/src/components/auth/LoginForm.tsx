import { AlertCircle, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { FormField } from '@/components/common/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginFormProps {
  email: string;
  password: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSuccess: () => void;
}

export function LoginForm({
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSuccess,
}: LoginFormProps) {
  const { login } = useAuth();
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    const nextErrors: { email?: string; password?: string } = {};

    if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Informe um e-mail válido.';
    }
    if (!password) {
      nextErrors.password = 'Informe sua senha.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setSubmitError('E-mail ou senha inválidos.');
      } else {
        setSubmitError(
          err instanceof ApiError ? err.message : 'Não foi possível entrar agora.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField id="login-email" label="E-mail" error={errors.email}>
        {(a11y) => (
          <Input
            {...a11y}
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => {
              onEmailChange(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            disabled={submitting}
          />
        )}
      </FormField>

      <FormField id="login-password" label="Senha" error={errors.password}>
        {(a11y) => (
          <Input
            {...a11y}
            type="password"
            autoComplete="current-password"
            placeholder="Sua senha"
            value={password}
            onChange={(e) => {
              onPasswordChange(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            disabled={submitting}
          />
        )}
      </FormField>

      {submitError && (
        <Alert variant="destructive">
          <AlertCircle className="text-red-700" strokeWidth={1.5} />
          <AlertDescription className="text-sm opacity-100">{submitError}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" size="lg" disabled={submitting} className="w-full">
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            Entrando...
          </>
        ) : (
          'Entrar'
        )}
      </Button>
    </form>
  );
}
