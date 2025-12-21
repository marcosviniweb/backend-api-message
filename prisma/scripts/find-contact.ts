import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function findContact() {
  const name = process.argv[2] || 'ADÃO BANDEIRA DOS SANTOS';
  
  console.log(`Buscando contato: ${name}\n`);

  const contact = await prisma.contact.findFirst({
    where: {
      name: {
        contains: name,
      },
    },
  });

  if (!contact) {
    console.log('Contato não encontrado!');
    await prisma.$disconnect();
    return;
  }

  console.log('--- Dados do Contato ---');
  console.log(`ID: ${contact.id}`);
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
}

findContact()
  .catch((e) => {
    console.error('Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

