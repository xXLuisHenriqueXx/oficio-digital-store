import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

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

  console.log(
    `Seed concluído: ${products.length} produtos e ${affiliates.length} afiliados sincronizados.`,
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
