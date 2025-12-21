import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkContacts() {
  console.log('Verificando estrutura dos contatos no banco...\n');

  // Buscar alguns contatos de exemplo
  const contacts = await prisma.contact.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
  });

  console.log(`Total de contatos no banco: ${await prisma.contact.count()}\n`);

  if (contacts.length === 0) {
    console.log('Nenhum contato encontrado no banco.');
    await prisma.$disconnect();
    return;
  }

  console.log('Exemplos de contatos (últimos 5):\n');

  contacts.forEach((contact, index) => {
    console.log(`--- Contato ${index + 1} (ID: ${contact.id}) ---`);
    console.log(`Nome: ${contact.name || '(vazio)'}`);
    console.log(`Telefone: ${contact.phone || '(vazio)'}`);
    console.log(`Email: ${contact.email || '(vazio)'}`);
    console.log(`CPF: ${contact.cpf || '(vazio)'}`);
    console.log(`Nascimento: ${contact.nasc || '(vazio)'}`);
    console.log(`Bairro: ${contact.bairro || '(vazio)'}`);
    console.log(`Rua: ${contact.rua || '(vazio)'}`);
    console.log(`Endereço: ${contact.endereco || '(vazio)'}`);
    console.log(`Número: ${contact.numero || '(vazio)'}`);
    console.log(`Cidade: ${contact.cidade || '(vazio)'}`);
    console.log(`Lote: ${contact.lote || '(vazio)'}`);
    console.log(`Metadata: ${contact.metadata ? JSON.stringify(contact.metadata, null, 2) : '(vazio)'}`);
    console.log('');
  });

  // Estatísticas
  const stats = {
    total: await prisma.contact.count(),
    comPhone: await prisma.contact.count({ where: { phone: { not: null } } }),
    comName: await prisma.contact.count({ where: { name: { not: null } } }),
    comCpf: await prisma.contact.count({ where: { cpf: { not: null } } }),
    comNasc: await prisma.contact.count({ where: { nasc: { not: null } } }),
    comBairro: await prisma.contact.count({ where: { bairro: { not: null } } }),
    comEndereco: await prisma.contact.count({ where: { endereco: { not: null } } }),
    comMetadata: await prisma.contact.count({ where: { metadata: { not: null } } }),
  };

  console.log('--- Estatísticas ---');
  console.log(`Total: ${stats.total}`);
  console.log(`Com telefone: ${stats.comPhone}`);
  console.log(`Com nome: ${stats.comName}`);
  console.log(`Com CPF: ${stats.comCpf}`);
  console.log(`Com nascimento: ${stats.comNasc}`);
  console.log(`Com bairro: ${stats.comBairro}`);
  console.log(`Com endereço: ${stats.comEndereco}`);
  console.log(`Com metadata: ${stats.comMetadata}`);
}

checkContacts()
  .catch((e) => {
    console.error('Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

