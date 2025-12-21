import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanHeaderContacts() {
  console.log('Removendo contatos com valores de cabeçalho...\n');

  const headerValues = ['NOME', 'CPF', 'TELEFONE', 'NASC', 'NASCIMENTO', 'ENDEREÇO', 'ENDERECO', 'NUM', 'NUMERO', 'BAIRRO', 'LOTE', 'NAME', 'PHONE'];

  // Buscar contatos suspeitos
  const contacts = await prisma.contact.findMany({
    where: {
      OR: [
        { name: { in: headerValues } },
        { phone: { in: headerValues } },
        { cpf: { in: headerValues } },
        { bairro: { in: headerValues } },
        { endereco: { in: headerValues } },
        { numero: { in: headerValues } },
        { lote: { in: headerValues } },
      ],
    },
  });

  console.log(`Encontrados ${contacts.length} contatos com valores de cabeçalho`);

  if (contacts.length > 0) {
    const ids = contacts.map(c => c.id);
    console.log(`IDs: ${ids.join(', ')}`);

    const deleted = await prisma.contact.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    console.log(`\n${deleted.count} contatos removidos com sucesso!`);
  } else {
    console.log('Nenhum contato com valores de cabeçalho encontrado.');
  }
}

cleanHeaderContacts()
  .catch((e) => {
    console.error('Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

