import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Migra dados do metadata (formato __EMPTY) para campos específicos
 */
async function migrateContactsMetadata() {
  console.log('Iniciando migração de dados do metadata para campos específicos...\n');

  const contacts = await prisma.contact.findMany({
    where: {
      metadata: { not: null },
    },
  });

  console.log(`Encontrados ${contacts.length} contatos com metadata para migrar\n`);

  let migrated = 0;
  let skipped = 0;
  let errors = 0;

  for (const contact of contacts) {
    const metadata = contact.metadata as Record<string, any> | null;

    if (!metadata) {
      skipped++;
      continue;
    }

    const updateData: any = {};

    try {
      // Mapear campos __EMPTY para campos específicos
      // __EMPTY = CPF (coluna 1)
      // __EMPTY_1 = NASC (coluna 2)
      // __EMPTY_2 = ENDEREÇO (coluna 3)
      // __EMPTY_3 = NUM (coluna 4)
      // __EMPTY_4 = BAIRRO (coluna 5)
      // __EMPTY_5 = TELEFONE (coluna 6)
      // __EMPTY_6 = LOTE (coluna 7)

      // CPF
      if (metadata.__EMPTY && !contact.cpf) {
        const cpf = String(metadata.__EMPTY).replace(/[.\-]/g, '').trim();
        if (cpf && cpf.length === 11) {
          updateData.cpf = cpf;
        }
      } else if (metadata.cpf && !contact.cpf) {
        updateData.cpf = String(metadata.cpf).replace(/[.\-]/g, '').trim();
      }

      // Nascimento
      if (metadata.__EMPTY_1 && !contact.nasc) {
        const dateStr = String(metadata.__EMPTY_1).trim();
        const date = parseDate(dateStr);
        if (date) {
          updateData.nasc = date;
        }
      } else if (metadata.nasc && !contact.nasc) {
        const date = parseDate(String(metadata.nasc));
        if (date) {
          updateData.nasc = date;
        }
      }

      // Endereço
      if (metadata.__EMPTY_2 && !contact.endereco) {
        const endereco = String(metadata.__EMPTY_2).trim();
        if (endereco && endereco !== '***' && endereco !== contact.name) {
          updateData.endereco = endereco;
        }
      } else if (metadata.endereco && !contact.endereco) {
        const endereco = String(metadata.endereco).trim();
        if (endereco && endereco !== '***' && endereco !== contact.name) {
          updateData.endereco = endereco;
        }
      }

      // Número
      if (metadata.__EMPTY_3 && !contact.numero) {
        const numero = String(metadata.__EMPTY_3).trim();
        if (numero && numero !== '***' && numero !== 'S/N' && numero !== contact.name) {
          updateData.numero = numero;
        }
      } else if (metadata.numero && !contact.numero) {
        const numero = String(metadata.numero).trim();
        if (numero && numero !== '***' && numero !== 'S/N' && numero !== contact.name) {
          updateData.numero = numero;
        }
      }

      // Bairro
      if (metadata.__EMPTY_4 && !contact.bairro) {
        const bairro = String(metadata.__EMPTY_4).trim();
        if (bairro && bairro !== '***') {
          updateData.bairro = bairro;
        }
      } else if (metadata.bairro && !contact.bairro) {
        updateData.bairro = String(metadata.bairro).trim();
      }

      // Telefone
      if (metadata.__EMPTY_5 && !contact.phone) {
        const phone = normalizePhone(String(metadata.__EMPTY_5).trim());
        if (phone) {
          // Verificar se já existe
          const existing = await prisma.contact.findUnique({
            where: { phone },
          });
          if (!existing) {
            updateData.phone = phone;
          }
        }
      } else if (metadata.telefone && !contact.phone) {
        const phone = normalizePhone(String(metadata.telefone).trim());
        if (phone) {
          const existing = await prisma.contact.findUnique({
            where: { phone },
          });
          if (!existing) {
            updateData.phone = phone;
          }
        }
      }

      // Lote
      if (metadata.__EMPTY_6 && !contact.lote) {
        const lote = String(metadata.__EMPTY_6).trim();
        if (lote && lote !== '***') {
          updateData.lote = lote;
        }
      } else if (metadata.lote && !contact.lote) {
        updateData.lote = String(metadata.lote).trim();
      }

      // Remover campos migrados do metadata
      if (Object.keys(updateData).length > 0) {
        const newMetadata: Record<string, any> = { ...metadata };
        delete newMetadata.__EMPTY;
        delete newMetadata.__EMPTY_1;
        delete newMetadata.__EMPTY_2;
        delete newMetadata.__EMPTY_3;
        delete newMetadata.__EMPTY_4;
        delete newMetadata.__EMPTY_5;
        delete newMetadata.__EMPTY_6;
        delete newMetadata.cpf;
        delete newMetadata.nasc;
        delete newMetadata.bairro;
        delete newMetadata.rua;
        delete newMetadata.endereco;
        delete newMetadata.numero;
        delete newMetadata.cidade;
        delete newMetadata.lote;
        delete newMetadata.telefone;

        // Limpar campos inválidos (que são nomes duplicados)
        Object.keys(newMetadata).forEach((key) => {
          if (newMetadata[key] === contact.name) {
            delete newMetadata[key];
          }
        });

        // Se metadata ficou vazio, setar como null
        if (Object.keys(newMetadata).length === 0) {
          updateData.metadata = null;
        } else {
          updateData.metadata = newMetadata;
        }

        await prisma.contact.update({
          where: { id: contact.id },
          data: updateData,
        });

        migrated++;
      } else {
        skipped++;
      }
    } catch (error) {
      console.error(`Erro ao migrar contato ${contact.id}: ${error.message}`);
      errors++;
    }
  }

  console.log('\n--- Migração Concluída ---');
  console.log(`✅ ${migrated} contatos migrados`);
  console.log(`⏭️  ${skipped} contatos pulados (sem campos para migrar)`);
  console.log(`❌ ${errors} erros`);
}

function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;

  const cleaned = dateStr.trim();

  // Formato DD/MM/YYYY
  const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  let match = cleaned.match(ddmmyyyy);
  if (match) {
    const [, day, month, year] = match;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }

  // Formato M/D/YYYY ou M/DD/YYYY (formato americano)
  const mddyyyy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
  match = cleaned.match(mddyyyy);
  if (match) {
    const [, month, day, year] = match;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }

  // Formato M/D/YY (ano de 2 dígitos)
  const mddyy = /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/;
  match = cleaned.match(mddyy);
  if (match) {
    const [, month, day, year] = match;
    // Assumir anos 00-30 como 2000-2030, 31-99 como 1931-1999
    const fullYear = parseInt(year) <= 30 ? 2000 + parseInt(year) : 1900 + parseInt(year);
    return new Date(fullYear, parseInt(month) - 1, parseInt(day));
  }

  // Formato YYYY-MM-DD
  const yyyymmdd = /^(\d{4})-(\d{2})-(\d{2})$/;
  match = cleaned.match(yyyymmdd);
  if (match) {
    const [, year, month, day] = match;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }

  return null;
}

function normalizePhone(phone: string): string | null {
  if (!phone) return null;

  let normalized = phone.trim().replace(/[\s\(\)\-]/g, '');

  if (!normalized.startsWith('+')) {
    const numbers = normalized.replace(/\D/g, '');

    if (numbers.startsWith('0')) {
      normalized = numbers.substring(1);
    } else {
      normalized = numbers;
    }

    if (normalized.length === 11 && normalized.startsWith('11')) {
      normalized = '+55' + normalized;
    } else if (normalized.length === 10) {
      normalized = '+5511' + normalized;
    } else if (normalized.length === 13 && normalized.startsWith('5594')) {
      normalized = '+' + normalized;
    } else if (normalized.length === 11 && normalized.startsWith('94')) {
      normalized = '+55' + normalized;
    } else if (normalized.length === 12 && normalized.startsWith('5594')) {
      normalized = '+' + normalized;
    } else if (!normalized.startsWith('55')) {
      normalized = '+55' + normalized;
    } else {
      normalized = '+' + normalized;
    }
  }

  return normalized;
}

migrateContactsMetadata()
  .catch((e) => {
    console.error('Erro na migração:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
