import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed do banco de dados...');

  // Criar usuário admin padrão
  const adminPassword = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@prefeitura.gov.br' },
    update: {},
    create: {
      email: 'admin@prefeitura.gov.br',
      password: adminPassword,
      name: 'Administrador',
      role: UserRole.ADMIN,
      active: true,
    },
  });

  console.log('Usuário admin criado:', admin.email);

  // Criar usuário operador de exemplo
  const operatorPassword = await bcrypt.hash('operador123', 10);

  const operator = await prisma.user.upsert({
    where: { email: 'operador@prefeitura.gov.br' },
    update: {},
    create: {
      email: 'operador@prefeitura.gov.br',
      password: operatorPassword,
      name: 'Operador',
      role: UserRole.OPERATOR,
      active: true,
    },
  });

  console.log('Usuário operador criado:', operator.email);

  // Criar alguns contatos de exemplo
  const contacts = [
    { phone: '+5511999990001', name: 'João Silva', email: 'joao@email.com' },
    { phone: '+5511999990002', name: 'Maria Santos', email: 'maria@email.com' },
    { phone: '+5511999990003', name: 'Pedro Oliveira', email: 'pedro@email.com' },
  ];

  for (const contact of contacts) {
    await prisma.contact.upsert({
      where: { phone: contact.phone },
      update: {},
      create: {
        ...contact,
        createdBy: admin.id,
      },
    });
  }

  console.log(`${contacts.length} contatos de exemplo criados`);

  // Criar uma lista de exemplo
  const list = await prisma.list.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Lista de Teste',
      description: 'Lista para testes iniciais',
      createdBy: admin.id,
    },
  });

  console.log('Lista de exemplo criada:', list.name);

  // Adicionar contatos à lista
  const allContacts = await prisma.contact.findMany();
  for (const contact of allContacts) {
    await prisma.listContact.upsert({
      where: {
        listId_contactId: {
          listId: list.id,
          contactId: contact.id,
        },
      },
      update: {},
      create: {
        listId: list.id,
        contactId: contact.id,
      },
    });
  }

  console.log(`Contatos adicionados à lista "${list.name}"`);

  // Criar um template de exemplo
  await prisma.template.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'hello_world',
      whatsappTemplateId: 'hello_world',
      language: 'pt_BR',
      components: {
        header: null,
        body: 'Olá {{1}}, esta é uma mensagem de teste.',
        footer: null,
      },
      active: true,
    },
  });

  console.log('Template de exemplo criado');

  console.log('Seed concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

