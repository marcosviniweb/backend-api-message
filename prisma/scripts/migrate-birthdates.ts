import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Migra datas de nascimento que ainda estão faltando
 * Busca em backups do metadata ou tenta re-importar
 */
async function migrateBirthdates() {
  console.log('Verificando datas de nascimento faltantes...\n');

  const contactsWithoutBirthdate = await prisma.contact.findMany({
    where: {
      nasc: null,
    },
    select: {
      id: true,
      name: true,
      metadata: true,
    },
  });

  console.log(`Encontrados ${contactsWithoutBirthdate.length} contatos sem data de nascimento\n`);

  if (contactsWithoutBirthdate.length === 0) {
    console.log('Todos os contatos já têm data de nascimento!');
    await prisma.$disconnect();
    return;
  }

  // Se ainda houver metadata com datas, tentar migrar
  let migrated = 0;
  let notFound = 0;

  for (const contact of contactsWithoutBirthdate.slice(0, 10)) {
    // Mostrar exemplo
    console.log(`Contato: ${contact.name}`);
    console.log(`Metadata: ${JSON.stringify(contact.metadata)}`);
    console.log('');
  }

  console.log(`\nTotal sem data: ${contactsWithoutBirthdate.length}`);
  console.log('Nota: Para migrar datas, será necessário re-importar o arquivo Excel original');
  console.log('ou fornecer um arquivo de atualização com as datas.');
}

migrateBirthdates()
  .catch((e) => {
    console.error('Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

