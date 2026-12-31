import { createFileRoute, useRouter } from '@tanstack/react-router';
import { FlaskConical } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';

interface AuthSearch {
  redirect?: string;
}

function isSafeRedirect(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//');
}

function validateAuthSearch(search: Record<string, unknown>): AuthSearch {
  return isSafeRedirect(search.redirect) ? { redirect: search.redirect } : {};
}

export const Route = createFileRoute('/entrar')({
  validateSearch: validateAuthSearch,
  component: AuthRoute,
});

function AuthRoute() {
  const { redirect } = Route.useSearch();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const targetHref = redirect ?? '/';

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      void router.navigate({ href: targetHref, replace: true });
    }
  }, [isAuthenticated, isLoading, router, targetHref]);

  function handleAuthenticated() {
    void router.navigate({ href: targetHref, replace: true });
  }

  function fillDemoAccount(email: string, password: string) {
    setActiveTab('login');
    setLoginEmail(email);
    setLoginPassword(password);
  }

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-5">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
          Acesse sua conta
        </h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe suas compras digitais ou gerencie a loja.
        </p>
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as 'login' | 'register')}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Entrar</TabsTrigger>
              <TabsTrigger value="register">Criar conta</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="mt-5">
              <LoginForm
                email={loginEmail}
                password={loginPassword}
                onEmailChange={setLoginEmail}
                onPasswordChange={setLoginPassword}
                onSuccess={handleAuthenticated}
              />
            </TabsContent>

            <TabsContent value="register" className="mt-5">
              <RegisterForm onSuccess={handleAuthenticated} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card className="border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <FlaskConical className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
              <span>Acesso rápido — Ambiente de testes</span>
            </div>
            <Badge variant="neutral">Sandbox</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Preenche os campos de login com uma conta de demonstração para avaliação.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDemoAccount('admin@oficiodigital.com.br', 'Admin@123')}
            >
              Preencher Admin
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDemoAccount('cliente@oficiodigital.com.br', 'Cliente@123')}
            >
              Preencher Cliente
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
