# Ofício Digital

Marketplace de produtos digitais feitos por criadores independentes brasileiros. A aplicação cobre catálogo pesquisável, checkout com Pix e cartão, processamento assíncrono via webhook assinado, entrega digital protegida por token, programa de afiliados com cálculo de comissão e painel administrativo.

## Funcionalidades implementadas

### Experiência do comprador

- Catálogo com busca textual, filtro por categoria, formato e faixa de preço, ordenação e preservação do parâmetro de indicação (`?ref=`) em toda a navegação.
- Página de detalhe do produto com resumo de entrega e acesso direto ao checkout.
- Checkout em duas colunas sem obrigatoriedade de login (guest checkout), com máscara e validação real de CPF, telefone brasileiro e código de afiliado opcional.
- Pré-preenchimento de nome e e-mail e vínculo automático do pedido à conta quando o comprador está autenticado.
- Acompanhamento do pedido em `/pedido/:code` com QR Code e código Pix copia-e-cola, contagem de expiração, histórico de tentativas, linha do tempo de eventos (`OrderEvent`), cancelamento e retentativa de pagamento em caso de falha.
- Liberação do token e download do comprovante de acesso digital (`/api/orders/:code/delivery`) somente quando o pedido está no status `PAID`.
- Consulta de pedidos em `/pedidos` por código (`OF-XXXXXX`), e-mail ou status, além da aba "Minhas compras" para usuários autenticados (`/api/me/orders`).

### Fluxo de pagamento e segurança

- Valor do pedido calculado no servidor a partir do preço ativo em `Product.priceCents`, ignorando qualquer valor vindo do cliente.
- Máquina de estados fechada para `OrderStatus` (`PENDING`, `AWAITING_PAYMENT`, `PAID`, `FAILED`, `CANCELED`) e `PaymentStatus`, bloqueando transições inválidas e mutações em pedidos terminais com HTTP 409.
- Idempotência dupla: header obrigatório `Idempotency-Key` na criação da cobrança (`POST /api/orders/:code/pay`) e deduplicação por `eventId` na tabela `WebhookEvent`.
- Validação de assinatura HMAC-SHA256 sobre o corpo bruto (`rawBody`) usando `crypto.timingSafeEqual`.
- Validação de expiração de cobranças Pix antes da confirmação via webhook; cobranças expiradas são marcadas como `FAILED`, sem liberar entrega nem comissão.
- Autenticação JWT com `bcryptjs`, controle de acesso por perfil (`CUSTOMER` e `ADMIN`), rate limit por rota (`120` req/min na API geral, `30` req/min em pagamento/webhook e `20` req/min em login/registro) e logs estruturados com `pino`, header `X-Request-Id` e redação de dados sensíveis (`authorization`, assinaturas, token de entrega, CPF e senhas).

### Painel administrativo (`/admin`)

- Protegido por JWT e perfil `ADMIN` tanto no backend quanto na rota do frontend.
- Visão geral com receita confirmada, contagem de pedidos por status, ticket médio, taxa de conversão, total de comissões de afiliados, comparação entre Pix e cartão e ranking de produtos por receita.
- Cadastro, edição e ativação/desativação de produtos sem exclusão física para preservar integridade dos pedidos históricos.
- Cadastro, edição de taxa em basis points (`commissionBps`) e acompanhamento de vendas e comissões por afiliado, mantendo o snapshot da taxa registrada em cada venda já confirmada.

## Stack e arquitetura

Backend em Node.js 20, TypeScript estrito, Express 4, Prisma 6, PostgreSQL 16, Zod, Pino, Swagger UI (`swagger-ui-express`), Vitest e Supertest.

Frontend em React 19, TypeScript estrito, Vite 6, TanStack Router (file-based routing), Tailwind CSS v4, componentes acessíveis baseados em shadcn/ui (Radix UI), Lucide e `qrcode.react`.

### Estrutura do monorepo

```text
oficio-digital-store/
├── docker-compose.yml          # Orquestração de PostgreSQL, backend e frontend
├── backend/
│   ├── Dockerfile              # Build multi-stage (node:20-slim) com migrate + seed
│   ├── prisma/                 # Schema, migrations e seed idempotente
│   ├── src/
│   │   ├── config/             # Validação de env (Zod), PrismaClient e logger Pino
│   │   ├── controllers/        # Parse de entrada/saída HTTP com Zod
│   │   ├── docs/               # Especificação OpenAPI 3.0.3
│   │   ├── domain/             # Regras puras (CPF, HMAC, máquina de estados, comissão, Pix, tokens, métricas)
│   │   ├── errors/             # AppError padronizado
│   │   ├── gateways/           # Interface PaymentGateway e SimulatedPaymentGateway
│   │   ├── middlewares/        # Auth/RBAC, rate limit, requestId e errorHandler
│   │   ├── routes/             # Registro das rotas REST e Swagger UI
│   │   ├── services/           # Regras de negócio e transações Prisma
│   │   └── utils/              # Hash de senha e assinatura/verificação JWT
│   └── tests/
│       ├── unit/               # Testes de regras de domínio e auth
│       └── integration/        # Testes HTTP de integração com Supertest no PostgreSQL
└── frontend/
    ├── Dockerfile              # Build Vite + servidor estático Nginx
    ├── nginx.conf              # Fallback SPA (try_files) para rotas diretas
    └── src/
        ├── api/                # Cliente fetch com Bearer token e endpoints tipados
        ├── components/         # Blocos por domínio (admin, auth, catalog, checkout, common, layout, orders, ui)
        ├── contexts/           # AuthContext (sessão JWT)
        ├── hooks/              # Hooks de pedido, produto e clipboard
        ├── routes/             # Árvore file-based do TanStack Router
        └── utils/              # Formatação BRL, datas e máscaras/validação de CPF e telefone
```

### Fluxo de pagamento e liquidação

```text
Checkout (Web / API)
  -> POST /api/orders              (cria Order PENDING, valida CPF/afiliado, grava ORDER_CREATED)
  -> POST /api/orders/:code/pay    (exige Idempotency-Key, chama PaymentGateway, grava PAYMENT_INITIATED)
  -> PaymentGateway                (retorna externalId + payload Pix ou metadados seguros de cartão)
  -> POST /api/webhooks/payments   (valida HMAC-SHA256 sobre rawBody, deduplica eventId)
  -> State Machine + Transação     (verifica expiração Pix, atualiza Payment/Order para PAID/FAILED/CANCELED)
  -> Pós-confirmação (se PAID)     (gera deliveryToken, grava PAYMENT_SUCCEEDED e cria AffiliateCommission)
```

## Gateway de pagamento e simulação

A integração de pagamento está isolada atrás da interface `PaymentGateway` (`backend/src/gateways/PaymentGateway.ts`), instanciada por uma factory controlada por `PAYMENT_GATEWAY_MODE`. Atualmente a aplicação opera com `SimulatedPaymentGateway` (`PAYMENT_GATEWAY_MODE=simulated`).

O ambiente Staging do gateway Juntos Se Faz exigia ativação mediante pagamento via Pix de R$ 8,90, e a equipe responsável foi contatada por e-mail para liberação. Seguindo a alternativa prevista no desafio, foi implementada uma simulação que percorre o mesmo pipeline de produção: criação da cobrança com `Idempotency-Key`, geração de payload Pix (EMV fictício claramente sinalizado como simulado) ou metadados seguros de cartão (sem nunca enviar número completo ou CVV ao servidor), assinatura do evento com HMAC-SHA256 usando `WEBHOOK_SECRET`, processamento no endpoint real de webhook, deduplicação de eventos, validação da máquina de estados, geração do token de entrega e cálculo de comissão de afiliado.

Para testar os três cenários (aprovação, falha e cancelamento), a tela do pedido exibe um painel de simulação quando o backend está em modo simulado, chamando `POST /api/payments/:paymentId/simulate-event` (rota que retorna 404 fora de `PAYMENT_GATEWAY_MODE=simulated`).

## Como executar o projeto

### Opção 1: com Docker Compose (recomendada)

Pré-requisitos: Docker e Docker Compose.

```bash
docker compose up --build
```

Ao subir, o container do backend aguarda o PostgreSQL ficar saudável, aplica as migrations (`prisma migrate deploy`), executa o seed idempotente (8 produtos, 2 afiliados e 2 usuários de teste) e inicia a API.

Endereços disponíveis após a inicialização:

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Swagger UI: http://localhost:3001/api/docs
- OpenAPI JSON: http://localhost:3001/api/docs.json

Para parar os containers mantendo o volume do banco:

```bash
docker compose down
```

### Opção 2: execução local (sem Docker para Node)

Pré-requisitos: Node.js 20+, npm e Docker (apenas para o PostgreSQL).

1. Suba somente o banco de dados:

```bash
docker compose up -d postgres
```

2. Configure e inicie o backend:

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

3. Em outro terminal, configure e inicie o frontend:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

No Windows PowerShell, substitua `cp` por `Copy-Item`.

## Contas de demonstração e códigos de afiliado

O seed (`backend/prisma/seed.ts`) cria os registros abaixo de forma idempotente:

| Tipo | Identificador | Credencial / Regra |
| --- | --- | --- |
| Usuário Admin | `admin@oficiodigital.com.br` | Senha `Admin@123` (`role: ADMIN`) |
| Usuário Cliente | `cliente@oficiodigital.com.br` | Senha `Cliente@123` (`role: CUSTOMER`) |
| Afiliado ativo | `PARCEIRO10` | Comissão de 10% (`1000` bps), Beatriz Alencar |
| Afiliado ativo | `CRIADOR15` | Comissão de 15% (`1500` bps), Thiago Medeiros |

## Variáveis de ambiente

### Backend (`backend/.env.example`)

| Variável | Obrigatória | Padrão / Exemplo | Descrição |
| --- | --- | --- | --- |
| `NODE_ENV` | Não | `development` | Ambiente de execução (`development`, `test` ou `production`). Em `test`, silencia logs e desativa rate limit. |
| `PORT` | Não | `3001` | Porta HTTP do servidor Express. |
| `DATABASE_URL` | Sim | `postgresql://postgres:postgres@localhost:5432/oficio_digital?schema=public` | String de conexão PostgreSQL usada pelo Prisma. |
| `FRONTEND_URL` | Sim | `http://localhost:5173` | Origem permitida no CORS. Aceita uma URL ou várias separadas por vírgula (ex.: `http://localhost:5173,http://localhost:8080`). A primeira URL é usada como base nos links de acesso. |
| `PAYMENT_GATEWAY_MODE` | Não | `simulated` | Seleciona a implementação da interface `PaymentGateway` e libera a rota de simulação quando igual a `simulated`. |
| `WEBHOOK_SECRET` | Sim | `replace-with-webhook-secret` | Segredo usado para assinar e verificar `x-webhook-signature` via HMAC-SHA256. |
| `JWT_SECRET` | Sim | `troque-por-um-segredo-forte-em-producao` | Chave de assinatura dos tokens JWT (mínimo de 16 caracteres). |
| `JWT_EXPIRES_IN` | Não | `7d` | Tempo de expiração dos tokens JWT. |

### Frontend (`frontend/.env.example`)

| Variável | Obrigatória | Padrão / Exemplo | Descrição |
| --- | --- | --- | --- |
| `VITE_API_URL` | Não | `http://localhost:3001` | URL base da API consumida pelo frontend em tempo de build/dev. |

## Documentação da API e exemplos

A especificação das rotas, schemas e códigos de erro (`400`, `401`, `403`, `404`, `409`, `429`) está disponível em:

- Interface interativa: `http://localhost:3001/api/docs`
- Especificação OpenAPI 3.0.3 em JSON: `http://localhost:3001/api/docs.json`

### 1. Listar produtos ativos

```bash
curl http://localhost:3001/api/products
```

Resposta (`200 OK`, resumida):

```json
[
  {
    "id": "c71f9c24-...",
    "slug": "guia-pratico-precificacao-freelancers",
    "title": "Guia Prático de Precificação para Freelancers",
    "subtitle": "Método direto para calcular hora técnica, escopo fechado e margem sem chutômetro",
    "category": "Negócios",
    "creatorName": "Marina Vasconcelos",
    "format": "PDF + Planilhas",
    "priceCents": 4900,
    "coverColor": "#2F4858",
    "active": true
  }
]
```

### 2. Criar pedido

```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "productSlug": "guia-pratico-precificacao-freelancers",
    "customerName": "Lucas Andrade",
    "customerEmail": "lucas@exemplo.com",
    "customerDocument": "529.982.247-25",
    "customerPhone": "11987654321",
    "affiliateCode": "PARCEIRO10"
  }'
```

Resposta (`201 Created`, resumida):

```json
{
  "id": "9f12a4b0-...",
  "code": "OF-7K4M2P",
  "amountCents": 4900,
  "status": "PENDING",
  "customerDocument": "***.982.247-**",
  "affiliateCode": "PARCEIRO10",
  "product": {
    "slug": "guia-pratico-precificacao-freelancers",
    "title": "Guia Prático de Precificação para Freelancers",
    "priceCents": 4900
  }
}
```

### 3. Iniciar pagamento Pix com idempotência

```bash
curl -X POST http://localhost:3001/api/orders/OF-7K4M2P/pay \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \
  -d '{"method": "PIX"}'
```

Resposta (`201 Created`, ou `200 OK` ao repetir a mesma `Idempotency-Key` para o mesmo pedido):

```json
{
  "order": {
    "code": "OF-7K4M2P",
    "status": "AWAITING_PAYMENT",
    "amountCents": 4900
  },
  "payment": {
    "id": "3d84e1a2-...",
    "gateway": "simulated-gateway",
    "externalId": "sim_pix_...",
    "method": "PIX",
    "status": "PENDING",
    "paymentPayload": {
      "pixCopyPaste": "000201...SIMULADO...",
      "expiresAt": "2026-12-31T18:45:00.000Z",
      "instructions": "Copie o código Pix acima..."
    }
  }
}
```

### 4. Simular confirmação via webhook assinado

```bash
curl -X POST http://localhost:3001/api/payments/3d84e1a2-.../simulate-event \
  -H "Content-Type: application/json" \
  -d '{"outcome": "succeeded"}'
```

Resposta (`200 OK`):

```json
{
  "received": true,
  "duplicated": false,
  "eventId": "sim_evt_..."
}
```

### 5. Consultar pedido pago e baixar entrega digital

```bash
curl http://localhost:3001/api/orders/OF-7K4M2P
```

Quando `status` for `PAID`, o campo `delivery` retorna `deliveryToken` e `downloadUrl`. Com esse token, o arquivo de acesso pode ser baixado:

```bash
curl -H "x-delivery-token: <deliveryToken>" \
  http://localhost:3001/api/orders/OF-7K4M2P/delivery
```

## Testes automatizados

Com o PostgreSQL rodando e o `backend/.env` configurado, execute a suíte no diretório `backend/`:

```bash
cd backend
npm test
```

A suíte usa Vitest e Supertest e está dividida em duas camadas:

- Testes unitários (`backend/tests/unit/`): validação e máscara de CPF (`cpf.test.ts`), máquina de estados de pedido e pagamento (`orderStateMachine.test.ts`), assinatura e verificação HMAC-SHA256 (`hmac.test.ts`), cálculo de comissão em basis points (`commission.test.ts`), expiração de cobrança Pix (`pixExpiration.test.ts`), comparação segura de tokens (`tokens.test.ts`), hash de senha e JWT (`auth.test.ts`) e agregação de métricas (`metrics.test.ts`).
- Testes de integração (`backend/tests/integration/`): catálogo, checkout, idempotência, webhook assinado, duplicidade, expiração de Pix, cancelamento, retentativa, entrega protegida e trilha `OrderEvent` (`checkout.test.ts`), além de registro, login, prevenção de escalonamento de privilégio, RBAC, CRUD administrativo de produtos, métricas e relatório de afiliados (`authAndAdmin.test.ts`).

Os testes de integração limpam apenas os registros criados durante a execução, preservando os dados do seed.

## Uso de inteligência artificial

Durante o desenvolvimento deste projeto foram utilizadas ferramentas de IA como apoio de engenharia:

- Gemini: planejamento arquitetural, divisão dos blocos de entrega, revisão de contratos HTTP e revisão técnica de decisões de segurança e modelagem.
- `agy cli`: assistente de implementação local para estruturação inicial do monorepo, geração de boilerplate de componentes baseados em shadcn/ui e rotas do TanStack Router, apoio na criação de casos de teste e revisão da documentação.

Todo o código produzido passou por revisão manual de diffs ao final de cada bloco, organização em commits atômicos por responsabilidade na branch de desenvolvimento, checagem da especificação OpenAPI, testes manuais dos fluxos no navegador em desktop e mobile e execução contínua da suíte automatizada com Vitest e Supertest e dos builds TypeScript/Vite.
