export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Ofício Digital API',
    version: '1.1.0',
    description:
      'API da loja Ofício Digital para catálogo de produtos digitais, pedidos com afiliados e trilha de eventos, pagamentos com idempotência, webhooks assinados e entrega digital. Todas as respostas incluem o header X-Request-Id para rastreabilidade.',
  },
  servers: [
    {
      url: 'http://localhost:3333',
      description: 'Desenvolvimento local',
    },
  ],
  tags: [
    { name: 'Health', description: 'Verificação de disponibilidade' },
    { name: 'Products', description: 'Catálogo de produtos digitais' },
    { name: 'Orders', description: 'Pedidos e checkout' },
    { name: 'Webhooks', description: 'Recebimento de eventos de pagamento' },
    { name: 'Sandbox', description: 'Simulação de eventos em ambiente local' },
  ],
  components: {
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'ORDER_NOT_FOUND' },
              message: { type: 'string', example: 'Pedido não encontrado.' },
              fields: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string', example: 'customerDocument' },
                    message: { type: 'string', example: 'CPF inválido.' },
                  },
                },
              },
            },
            required: ['code', 'message'],
          },
        },
        required: ['error'],
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          slug: { type: 'string', example: 'guia-pratico-precificacao-freelancers' },
          title: { type: 'string', example: 'Guia Prático de Precificação para Freelancers' },
          subtitle: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string', example: 'Negócios' },
          creatorName: { type: 'string', example: 'Marina Vasconcelos' },
          format: { type: 'string', example: 'PDF + Planilhas' },
          priceCents: { type: 'integer', example: 4900 },
          coverColor: { type: 'string', example: '#2F4858' },
          active: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Payment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          orderId: { type: 'string', format: 'uuid' },
          gateway: { type: 'string', example: 'simulated-gateway' },
          externalId: { type: 'string', nullable: true, example: 'sim_pix_8f1c9a0e' },
          method: { type: 'string', enum: ['PIX', 'CARD'] },
          status: {
            type: 'string',
            enum: ['PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELED'],
          },
          idempotencyKey: { type: 'string', example: 'order-OF-7K2M9P-attempt-1' },
          paymentPayload: { type: 'object', nullable: true },
          failureReason: { type: 'string', nullable: true },
          paidAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      OrderEvent: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          orderId: { type: 'string', format: 'uuid' },
          type: {
            type: 'string',
            enum: [
              'ORDER_CREATED',
              'PAYMENT_INITIATED',
              'WEBHOOK_RECEIVED',
              'PAYMENT_SUCCEEDED',
              'PAYMENT_FAILED',
              'ORDER_CANCELED',
              'DELIVERY_ACCESSED',
            ],
          },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AffiliateSummary: {
        type: 'object',
        nullable: true,
        properties: {
          code: { type: 'string', example: 'PARCEIRO10' },
          name: { type: 'string', example: 'Beatriz Alencar' },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          code: { type: 'string', example: 'OF-7K2M9P' },
          productId: { type: 'string', format: 'uuid' },
          customerName: { type: 'string', example: 'Lucas Andrade' },
          customerEmail: { type: 'string', format: 'email', example: 'lucas@exemplo.com' },
          customerDocument: { type: 'string', example: '***.982.247-**' },
          customerPhone: { type: 'string', example: '11987654321' },
          affiliateCode: { type: 'string', nullable: true, example: 'PARCEIRO10' },
          affiliateId: { type: 'string', format: 'uuid', nullable: true },
          amountCents: { type: 'integer', example: 4900 },
          status: {
            type: 'string',
            enum: ['PENDING', 'AWAITING_PAYMENT', 'PAID', 'FAILED', 'CANCELED'],
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          product: { $ref: '#/components/schemas/Product' },
        },
      },
      OrderDetail: {
        allOf: [
          { $ref: '#/components/schemas/Order' },
          {
            type: 'object',
            properties: {
              affiliate: { $ref: '#/components/schemas/AffiliateSummary' },
              payments: {
                type: 'array',
                items: { $ref: '#/components/schemas/Payment' },
              },
              events: {
                type: 'array',
                items: { $ref: '#/components/schemas/OrderEvent' },
              },
              delivery: {
                type: 'object',
                nullable: true,
                properties: {
                  deliveryToken: { type: 'string' },
                  accessUrl: { type: 'string', format: 'uri' },
                  downloadUrl: { type: 'string', example: '/api/orders/OF-7K2M9P/delivery' },
                  instructions: { type: 'string' },
                },
              },
            },
          },
        ],
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Status da aplicação',
        responses: {
          '200': {
            description: 'Serviço ativo',
            content: {
              'application/json': {
                example: { status: 'ok', timestamp: '2026-12-29T17:00:00.000Z' },
              },
            },
          },
        },
      },
    },
    '/api/products': {
      get: {
        tags: ['Products'],
        summary: 'Listar produtos ativos',
        responses: {
          '200': {
            description: 'Lista de produtos ordenados por criação',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Product' },
                },
              },
            },
          },
        },
      },
    },
    '/api/products/{slug}': {
      get: {
        tags: ['Products'],
        summary: 'Detalhar produto por slug',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'guia-pratico-precificacao-freelancers',
          },
        ],
        responses: {
          '200': {
            description: 'Detalhes do produto',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Product' },
              },
            },
          },
          '404': {
            description: 'Produto não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/orders': {
      post: {
        tags: ['Orders'],
        summary: 'Criar pedido',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'productSlug',
                  'customerName',
                  'customerEmail',
                  'customerDocument',
                  'customerPhone',
                ],
                properties: {
                  productSlug: { type: 'string' },
                  customerName: { type: 'string' },
                  customerEmail: { type: 'string', format: 'email' },
                  customerDocument: { type: 'string' },
                  customerPhone: { type: 'string' },
                  affiliateCode: { type: 'string' },
                },
              },
              example: {
                productSlug: 'guia-pratico-precificacao-freelancers',
                customerName: 'Lucas Andrade',
                customerEmail: 'lucas@exemplo.com',
                customerDocument: '529.982.247-25',
                customerPhone: '11987654321',
                affiliateCode: 'PARCEIRO10',
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Pedido criado',
            headers: {
              'X-Request-Id': {
                description: 'Identificador de rastreabilidade da requisição',
                schema: { type: 'string' },
              },
            },
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Order' },
              },
            },
          },
          '400': {
            description: 'Dados inválidos (incluindo CPF inválido ou INVALID_AFFILIATE_CODE)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '404': {
            description: 'Produto não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
      get: {
        tags: ['Orders'],
        summary: 'Listar pedidos com paginação e filtros',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
          },
          {
            name: 'status',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['PENDING', 'AWAITING_PAYMENT', 'PAID', 'FAILED', 'CANCELED'],
            },
          },
          { name: 'email', in: 'query', schema: { type: 'string', format: 'email' } },
        ],
        responses: {
          '200': {
            description: 'Lista paginada de pedidos com CPF mascarado',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Order' },
                    },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer' },
                        limit: { type: 'integer' },
                        total: { type: 'integer' },
                        totalPages: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
          '400': {
            description: 'Parâmetros de consulta inválidos',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/orders/{code}': {
      get: {
        tags: ['Orders'],
        summary: 'Consultar pedido por código',
        parameters: [
          {
            name: 'code',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'OF-7K2M9P',
          },
        ],
        responses: {
          '200': {
            description: 'Detalhes do pedido, pagamentos e entrega (somente quando PAID)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderDetail' },
              },
            },
          },
          '404': {
            description: 'Pedido não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/orders/{code}/delivery': {
      get: {
        tags: ['Orders'],
        summary: 'Baixar comprovante e acesso digital do pedido pago',
        parameters: [
          {
            name: 'code',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'OF-7K2M9P',
          },
          {
            name: 'x-delivery-token',
            in: 'header',
            required: false,
            schema: { type: 'string' },
            description: 'Token de entrega retornado após confirmação do pagamento.',
          },
          {
            name: 'token',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Alternativa ao header x-delivery-token.',
          },
        ],
        responses: {
          '200': {
            description: 'Arquivo texto UTF-8 com resumo e instruções de acesso',
            headers: {
              'Content-Disposition': {
                schema: { type: 'string', example: 'attachment; filename="acesso-OF-7K2M9P.txt"' },
              },
              'X-Request-Id': {
                schema: { type: 'string' },
              },
            },
            content: {
              'text/plain': {
                schema: { type: 'string' },
              },
            },
          },
          '403': {
            description: 'Pedido ainda não pago ou token inválido (DELIVERY_ACCESS_DENIED)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '404': {
            description: 'Pedido não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/orders/{code}/pay': {
      post: {
        tags: ['Orders'],
        summary: 'Iniciar pagamento de um pedido (idempotente)',
        parameters: [
          {
            name: 'code',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'OF-7K2M9P',
          },
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: true,
            schema: { type: 'string' },
            example: 'idem-OF-7K2M9P-1',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              examples: {
                pix: {
                  summary: 'Pagamento via Pix',
                  value: { method: 'PIX' },
                },
                card: {
                  summary: 'Pagamento via Cartão (metadados seguros)',
                  value: {
                    method: 'CARD',
                    card: {
                      holderName: 'Lucas Andrade',
                      last4: '4242',
                      brand: 'visa',
                      simulateOutcome: 'approve',
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Cobrança criada',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    order: { $ref: '#/components/schemas/Order' },
                    payment: { $ref: '#/components/schemas/Payment' },
                  },
                },
              },
            },
          },
          '200': {
            description: 'Replay idempotente retornando o pagamento existente',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    order: { $ref: '#/components/schemas/Order' },
                    payment: { $ref: '#/components/schemas/Payment' },
                  },
                },
              },
            },
          },
          '400': {
            description: 'Header Idempotency-Key ausente ou payload inválido',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '404': {
            description: 'Pedido não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '409': {
            description: 'Conflito de Idempotency-Key ou transição de estado inválida',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/orders/{code}/cancel': {
      post: {
        tags: ['Orders'],
        summary: 'Cancelar pedido',
        parameters: [
          {
            name: 'code',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'OF-7K2M9P',
          },
        ],
        responses: {
          '200': {
            description: 'Pedido cancelado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Order' },
              },
            },
          },
          '404': {
            description: 'Pedido não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '409': {
            description: 'Pedido em estado terminal (PAID ou CANCELED)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/webhooks/payments': {
      post: {
        tags: ['Webhooks'],
        summary: 'Processar webhook assinado de pagamento',
        parameters: [
          {
            name: 'x-webhook-signature',
            in: 'header',
            required: true,
            schema: { type: 'string' },
            description: 'Assinatura HMAC-SHA256 em hexadecimal do raw body.',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['eventId', 'eventType', 'externalId'],
                properties: {
                  eventId: { type: 'string' },
                  eventType: {
                    type: 'string',
                    enum: ['payment.succeeded', 'payment.failed', 'payment.canceled'],
                  },
                  externalId: { type: 'string' },
                  failureReason: { type: 'string' },
                },
              },
              example: {
                eventId: 'evt_20261229_001',
                eventType: 'payment.succeeded',
                externalId: 'sim_pix_8f1c9a0e',
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Evento recebido (novo ou duplicado)',
            content: {
              'application/json': {
                example: { received: true, duplicated: false },
              },
            },
          },
          '400': {
            description: 'Payload inválido',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '401': {
            description: 'Assinatura HMAC ausente ou inválida',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '404': {
            description: 'Pagamento não encontrado para o externalId informado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '409': {
            description: 'Transição de estado inválida',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/payments/{paymentId}/simulate-event': {
      post: {
        tags: ['Sandbox'],
        summary: 'Simular evento de webhook (somente PAYMENT_GATEWAY_MODE=simulated)',
        parameters: [
          {
            name: 'paymentId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['outcome'],
                properties: {
                  outcome: { type: 'string', enum: ['succeeded', 'failed', 'canceled'] },
                  failureReason: { type: 'string' },
                },
              },
              example: { outcome: 'succeeded' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Evento simulado assinado e processado pelo pipeline real de webhook',
            content: {
              'application/json': {
                example: { received: true, duplicated: false, eventId: 'sim_evt_...' },
              },
            },
          },
          '400': {
            description: 'Parâmetros inválidos',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '404': {
            description: 'Rota indisponível fora do modo simulated ou pagamento não encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          '409': {
            description: 'Transição de estado inválida',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
  },
} as const;
