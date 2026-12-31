import { AlertCircle, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { FormField } from '@/components/common/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegisterErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

interface RegisterFormProps {
  onSuccess: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    const nextErrors: RegisterErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Informe seu nome completo.';
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Informe um e-mail válido.';
    }
    if (password.length < 8) {
      nextErrors.password = 'A senha deve ter no mínimo 8 caracteres.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'As senhas não conferem.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_ALREADY_IN_USE') {
          setErrors((prev) => ({ ...prev, email: 'Este e-mail já está cadastrado.' }));
        }
        setSubmitError(err.message);
      } else {
        setSubmitError('Não foi possível criar sua conta agora.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField id="register-name" label="Nome completo" error={errors.name}>
        {(a11y) => (
          <Input
            {...a11y}
            type="text"
            autoComplete="name"
            placeholder="Ex.: Clara Mendes"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            disabled={submitting}
          />
        )}
      </FormField>

      <FormField id="register-email" label="E-mail" error={errors.email}>
        {(a11y) => (
          <Input
            {...a11y}
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            disabled={submitting}
          />
        )}
      </FormField>

      <FormField
        id="register-password"
        label="Senha"
        hint="Mínimo de 8 caracteres."
        error={errors.password}
      >
        {(a11y) => (
          <Input
            {...a11y}
            type="password"
            autoComplete="new-password"
            placeholder="Crie uma senha"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            disabled={submitting}
          />
        )}
      </FormField>

      <FormField
        id="register-confirm-password"
        label="Confirmar senha"
        error={errors.confirmPassword}
      >
        {(a11y) => (
          <Input
            {...a11y}
            type="password"
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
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
            Criando conta...
          </>
        ) : (
          'Criar conta'
        )}
      </Button>
    </form>
  );
}
