import 'dotenv/config';
import { PrismaClient, type UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const products = [
  {
    slug: 'guia-pratico-precificacao-freelancers',
    title: 'Guia Prático de Precificação para Freelancers',
    subtitle: 'Método direto para calcular hora técnica, escopo fechado e margem sem chutômetro',
    description:
      'Material prático para profissionais autônomos estruturarem preços com base em custos fixos, capacidade produtiva e reserva de impostos. Inclui cenários reais de orçamento, revisão de reajuste anual e planilhas editáveis para simulação rápida.',
    category: 'Negócios',
    creatorName: 'Marina Vasconcelos',
    format: 'PDF + Planilhas',
    priceCents: 4900,
    coverColor: '#2F4858',
    active: true,
  },
  {
    slug: 'kit-contratos-propostas-prestadores-servico',
    title: 'Kit de Contratos e Propostas para Prestadores de Serviço',
    subtitle: 'Modelos editáveis de contrato, proposta comercial e aditivo de escopo',
    description:
      'Conjunto de documentos prontos para adaptar no dia a dia de projetos de design, tecnologia e consultoria. Traz cláusulas claras sobre entregas, revisões, prazos de pagamento, propriedade intelectual e cancelamento.',
    category: 'Jurídico & Gestão',
    creatorName: 'Henrique Nogueira',
    format: 'Documentos editáveis',
    priceCents: 7900,
    coverColor: '#4A5D4E',
    active: true,
  },
  {
    slug: 'sistema-financas-pessoais-notion',
    title: 'Sistema de Finanças Pessoais no Notion',
    subtitle: 'Painel enxuto para controle de fluxo de caixa, contas recorrentes e metas',
    description:
      'Template organizado para acompanhar entradas, despesas fixas, parcelamentos no cartão e reservas mensais sem fórmulas complexas. Acompanha guia em vídeo objetivo mostrando como configurar e manter a rotina em 10 minutos por semana.',
    category: 'Produtividade',
    creatorName: 'Camila Figueiredo',
    format: 'Template + Guia em vídeo',
    priceCents: 6900,
    coverColor: '#6B4E3D',
    active: true,
  },
  {
    slug: 'workshop-arquitetura-apis-rest-na-pratica',
    title: 'Workshop: Arquitetura de APIs REST na Prática',
    subtitle: 'Modelagem de recursos, validação, erros consistentes e testes de integração',
    description:
      'Gravação de 3 horas construindo uma API REST do zero com foco em contratos claros, tratamento centralizado de erros, idempotência e organização de camadas sem complexidade desnecessária. Inclui acesso ao repositório completo comentado.',
    category: 'Engenharia de Software',
    creatorName: 'Rafael Bittencourt',
    format: 'Gravação 3h + Repositório',
    priceCents: 14900,
    coverColor: '#3B3A4D',
    active: true,
  },
  {
    slug: 'kit-wireframes-fluxos-checkout-figma',
    title: 'Kit de Wireframes e Fluxos de Checkout no Figma',
    subtitle: 'Telas prontas de vitrine, carrinho, Pix, cartão e acompanhamento de pedido',
    description:
      'Biblioteca organizada no Figma com componentes responsivos para lojas digitais e fluxos de pagamento brasileiros. Inclui estados de erro, carregamento, validação de CPF e telas de confirmação prontas para adaptar em projetos de produto.',
    category: 'Design & Produto',
    creatorName: 'Bianca Ferraz',
    format: 'Arquivo Figma',
    priceCents: 8900,
    coverColor: '#1E3A5F',
    active: true,
  },
  {
    slug: 'checklist-pratico-seguranca-apis-nodejs',
    title: 'Checklist Prático de Segurança para APIs Node.js',
    subtitle: 'Revisão objetiva de autenticação, rate limit, headers, webhooks e logs',
    description:
      'Guia direto para revisar serviços Express e Fastify antes de ir para produção. Reúne pontos de checagem sobre validação de entrada, assinatura HMAC, proteção contra abuso de requisições, redação de dados sensíveis e controle de acesso.',
    category: 'Engenharia de Software',
    creatorName: 'Gustavo Peixoto',
    format: 'PDF + Checklist',
    priceCents: 5900,
    coverColor: '#274C5E',
    active: true,
  },
  {
    slug: 'planilha-controle-projetos-horas-agencias',
    title: 'Planilha de Controle de Projetos e Horas para Agências',
    subtitle: 'Acompanhamento de margem por cliente, horas alocadas e entregas mensais',
    description:
      'Conjunto de planilhas editáveis para estúdios e pequenas agências acompanharem horas trabalhadas, custo real da equipe e rentabilidade por contrato. Compatível com Excel e Google Sheets, acompanhado de um exemplo preenchido.',
    category: 'Negócios',
    creatorName: 'Daniela Prado',
    format: 'Planilhas editáveis',
    priceCents: 3900,
    coverColor: '#375A47',
    active: true,
  },
  {
    slug: 'workshop-testes-automatizados-vitest-supertest',
    title: 'Workshop: Testes Automatizados com Vitest e Supertest',
    subtitle: 'Testes unitários de regras de domínio e suítes de integração em banco real',
    description:
      'Gravação de 2h30 mostrando como estruturar testes rápidos e confiáveis em projetos TypeScript com banco PostgreSQL. Cobre organização de fixtures, limpeza isolada de dados, testes de webhooks e validação de estados críticos.',
    category: 'Engenharia de Software',
    creatorName: 'Rodrigo Tavares',
    format: 'Gravação 2h30 + Código',
    priceCents: 12900,
    coverColor: '#334155',
    active: true,
  },
];

const affiliates = [
  {
    code: 'PARCEIRO10',
    name: 'Beatriz Alencar',
    email: 'beatriz@parceiros.oficiodigital.local',
    commissionBps: 1000,
    active: true,
  },
  {
    code: 'CRIADOR15',
    name: 'Thiago Medeiros',
    email: 'thiago@criadores.oficiodigital.local',
    commissionBps: 1500,
    active: true,
  },
];

const demoUsers: Array<{ name: string; email: string; password: string; role: UserRole }> = [
  {
    name: 'Admin Ofício Digital',
    email: 'admin@oficiodigital.com.br',
    password: 'Admin@123',
    role: 'ADMIN',
  },
  {
    name: 'Cliente Demonstração',
    email: 'cliente@oficiodigital.com.br',
    password: 'Cliente@123',
    role: 'CUSTOMER',
  },
];

async function main() {
  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        title: product.title,
        subtitle: product.subtitle,
        description: product.description,
        category: product.category,
        creatorName: product.creatorName,
        format: product.format,
        priceCents: product.priceCents,
        coverColor: product.coverColor,
        active: product.active,
      },
      create: product,
    });
  }

  for (const affiliate of affiliates) {
    await prisma.affiliate.upsert({
      where: { code: affiliate.code },
      update: {
        name: affiliate.name,
        email: affiliate.email,
        commissionBps: affiliate.commissionBps,
        active: affiliate.active,
      },
      create: affiliate,
    });
  }

  for (const user of demoUsers) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        passwordHash,
        role: user.role,
      },
      create: {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
      },
    });
  }

  console.log(
    `Seed concluído: ${products.length} produtos, ${affiliates.length} afiliados e ${demoUsers.length} usuários sincronizados.`,
  );
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
