import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixContact() {
  const name = 'ADÃO BANDEIRA DOS SANTOS';
  
  console.log(`Corrigindo contato: ${name}\n`);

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

  console.log('--- Dados ANTES ---');
  console.log(`Telefone: ${contact.phone || '(vazio)'}`);
  console.log(`CPF: ${contact.cpf || '(vazio)'}`);
  console.log(`Bairro: ${contact.bairro || '(vazio)'}`);
  console.log(`Cidade: ${contact.cidade || '(vazio)'}`);
  console.log(`Endereço: ${contact.endereco || '(vazio)'}`);
  console.log(`Número: ${contact.numero || '(vazio)'}`);

  // Corrigir: telefone está no CPF
  const phoneFromCpf = contact.cpf;
  // Normalizar telefone
  let normalizedPhone = '';
  if (phoneFromCpf) {
    let cleaned = phoneFromCpf.replace(/[\s\(\)\-]/g, '');
    const numbers = cleaned.replace(/\D/g, '');
    if (numbers.length === 11 && numbers.startsWith('94')) {
      normalizedPhone = '+55' + numbers;
    } else if (numbers.startsWith('55')) {
      normalizedPhone = '+' + numbers;
    } else {
      normalizedPhone = '+55' + numbers;
    }
  }

  // Corrigir: cidade está no bairro
  const cidadeFromBairro = contact.bairro;

  // Limpar prefixos do endereço e número
  let cleanEndereco = contact.endereco || '';
  cleanEndereco = cleanEndereco.replace(/^(RUA\s*:?\s*)/i, '').trim();
  
  let cleanNumero = contact.numero || '';
  cleanNumero = cleanNumero.replace(/^(N[º°]?\s*:?\s*)/i, '').trim();

  const updated = await prisma.contact.update({
    where: { id: contact.id },
    data: {
      phone: normalizedPhone || null,
      cpf: null, // Limpar CPF que estava com telefone
      bairro: 'RIO VERDE', // Bairro correto da planilha
      cidade: cidadeFromBairro || null,
      endereco: cleanEndereco || null,
      numero: cleanNumero || null,
    },
  });

  console.log('\n--- Dados DEPOIS ---');
  console.log(`Telefone: ${updated.phone || '(vazio)'}`);
  console.log(`CPF: ${updated.cpf || '(vazio)'}`);
  console.log(`Bairro: ${updated.bairro || '(vazio)'}`);
  console.log(`Cidade: ${updated.cidade || '(vazio)'}`);
  console.log(`Endereço: ${updated.endereco || '(vazio)'}`);
  console.log(`Número: ${updated.numero || '(vazio)'}`);
  console.log('\nContato corrigido com sucesso!');
}

fixContact()
  .catch((e) => {
    console.error('Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

