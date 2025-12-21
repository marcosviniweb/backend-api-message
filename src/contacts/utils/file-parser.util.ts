import * as xlsx from 'xlsx';
import * as fs from 'fs';
import { parse } from 'csv-parse/sync';
import { CreateContactDto } from '../dto/create-contact.dto';
import { Logger } from '@nestjs/common';

export class FileParserUtil {
  private static readonly logger = new Logger(FileParserUtil.name);

  /**
   * Verifica se uma linha é cabeçalho
   */
  private static isHeaderRow(row: any): boolean {
    const values = Object.values(row).map(v => String(v).toUpperCase().trim());
    const headerKeywords = ['NOME', 'CPF', 'TELEFONE', 'NASC', 'ENDEREÇO', 'NUM', 'BAIRRO', 'LOTE', 'NAME', 'PHONE'];
    
    // Se todos os valores são palavras-chave de cabeçalho, é cabeçalho
    const matches = values.filter(v => headerKeywords.some(k => v.includes(k))).length;
    return matches >= 3; // Se 3+ colunas são cabeçalhos, é linha de cabeçalho
  }

  static async parseExcel(filePath: string): Promise<CreateContactDto[]> {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Tentar detectar header row
    let headerRow = 0;
    const range = xlsx.utils.decode_range(worksheet['!ref'] || 'A1');
    
    // Verificar se primeira linha tem cabeçalhos válidos
    const firstRow = xlsx.utils.sheet_to_json(worksheet, { 
      range: `A${range.s.r + 1}:${xlsx.utils.encode_col(range.s.c)}${range.s.r + 1}`,
      header: 1,
      defval: '',
    })[0] as string[];
    
    const hasEmptyHeaders = firstRow.some((cell: any) => 
      String(cell).includes('__EMPTY') || !cell || cell === ''
    );
    
    if (hasEmptyHeaders && range.s.r + 2 <= range.e.r) {
      headerRow = 1;
      this.logger.warn('Cabeçalhos vazios detectados, usando segunda linha como header');
    }
    
    // Ler dados com header row detectado
    const data = xlsx.utils.sheet_to_json(worksheet, {
      defval: '',
      raw: false,
      header: headerRow,
    });

    // Log para debug
    if (data.length > 0) {
      const firstRowKeys = Object.keys(data[0]);
      this.logger.log(`=== COLUNAS DETECTADAS NO EXCEL ===`);
      firstRowKeys.forEach((key, i) => {
        this.logger.log(`  [${i}] "${key}"`);
      });
      this.logger.log(`=== PRIMEIRA LINHA DE DADOS ===`);
      Object.entries(data[0]).forEach(([key, value]) => {
        this.logger.log(`  "${key}" = "${value}"`);
      });
      
      // Verificar se primeira linha é cabeçalho
      if (this.isHeaderRow(data[0])) {
        this.logger.warn('Primeira linha detectada como cabeçalho, removendo...');
        data.shift(); // Remove primeira linha
      }
      
      // Se ainda tem __EMPTY, tentar mapear pela posição
      if (firstRowKeys.some(k => k.includes('__EMPTY'))) {
        this.logger.warn('Colunas __EMPTY detectadas, tentando mapear por posição');
        return this.parseExcelByPosition(worksheet, headerRow);
      }
    }

    return data
      .filter((row: any) => !this.isHeaderRow(row)) // Remove linhas de cabeçalho
      .map((row: any, index: number) => {
        try {
          return this.parseRow(row);
        } catch (error) {
          this.logger.warn(`Erro ao processar linha ${index + 1}: ${error.message}`);
          return {} as CreateContactDto;
        }
      })
      .filter((contact) => contact.phone || contact.name);
  }

  /**
   * Parse quando colunas vêm como __EMPTY (mapeia por posição)
   */
  private static parseExcelByPosition(worksheet: any, headerRow: number): CreateContactDto[] {
    const range = xlsx.utils.decode_range(worksheet['!ref'] || 'A1');
    const contacts: CreateContactDto[] = [];
    
    // Mapeamento esperado por posição
    // Coluna 0: NOME, 1: CPF, 2: NASC, 3: ENDEREÇO, 4: NUM, 5: BAIRRO, 6: TELEFONE, 7: LOTE
    
    for (let row = headerRow + 1; row <= range.e.r; row++) {
      const rowData: any = {};
      
      // Ler cada coluna
      for (let col = 0; col <= range.e.c; col++) {
        const cellAddress = xlsx.utils.encode_cell({ r: row, c: col });
        const cell = worksheet[cellAddress];
        if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
          rowData[`COL_${col}`] = String(cell.v).trim();
        }
      }
      
      // Verificar se é linha de cabeçalho
      const values = Object.values(rowData).map(v => String(v).toUpperCase());
      const isHeader = values.some(v => 
        ['NOME', 'CPF', 'TELEFONE', 'NASC', 'ENDEREÇO', 'NUM', 'BAIRRO', 'LOTE'].some(k => v.includes(k))
      );
      
      if (isHeader) {
        continue; // Pula linha de cabeçalho
      }
      
      // Mapear por posição
      const contact: CreateContactDto = {};
      
      if (rowData.COL_0) {
        const name = this.cleanName(String(rowData.COL_0));
        if (name && !this.isHeaderValue(name)) {
          contact.name = name;
        }
      }
      if (rowData.COL_1) {
        const cpf = String(rowData.COL_1).trim();
        if (cpf && cpf !== 'CPF' && !this.isHeaderValue(cpf)) {
          contact.cpf = this.normalizeCPF(cpf);
        }
      }
      if (rowData.COL_2) {
        const nasc = String(rowData.COL_2).trim();
        if (nasc && nasc !== 'NASC' && !this.isHeaderValue(nasc)) {
          contact.nasc = this.normalizeDate(nasc);
        }
      }
      if (rowData.COL_3) {
        const endereco = this.cleanValue(String(rowData.COL_3), false);
        if (endereco && endereco !== 'ENDEREÇO' && !this.isHeaderValue(endereco)) {
          contact.endereco = endereco;
        }
      }
      if (rowData.COL_4) {
        const numero = this.cleanValue(String(rowData.COL_4), false);
        if (numero && numero !== 'NUM' && !this.isHeaderValue(numero)) {
          contact.numero = numero;
        }
      }
      if (rowData.COL_5) {
        const bairro = this.cleanValue(String(rowData.COL_5), false);
        if (bairro && bairro !== 'BAIRRO' && !this.isHeaderValue(bairro)) {
          contact.bairro = bairro;
        }
      }
      if (rowData.COL_6) {
        const phone = String(rowData.COL_6).trim();
        if (phone && phone !== 'TELEFONE' && !this.isHeaderValue(phone)) {
          contact.phone = this.normalizePhone(phone);
        }
      }
      if (rowData.COL_7) {
        const lote = this.cleanValue(String(rowData.COL_7), false);
        if (lote && lote !== 'LOTE' && !this.isHeaderValue(lote)) {
          contact.lote = lote;
        }
      }
      
      if (contact.phone || contact.name) {
        contacts.push(contact);
      }
    }
    
    return contacts;
  }

  /**
   * Verifica se um valor é cabeçalho
   */
  private static isHeaderValue(value: string): boolean {
    const upper = value.toUpperCase().trim();
    const headers = ['NOME', 'CPF', 'TELEFONE', 'NASC', 'NASCIMENTO', 'ENDEREÇO', 'ENDERECO', 'NUM', 'NUMERO', 'BAIRRO', 'LOTE', 'NAME', 'PHONE'];
    return headers.includes(upper);
  }

  static async parseCSV(filePath: string): Promise<CreateContactDto[]> {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      relax_quotes: true,
    });

    if (records.length > 0) {
      this.logger.debug(`Colunas CSV detectadas: ${Object.keys(records[0]).join(', ')}`);
    }

    return records
      .filter((row: any) => !this.isHeaderRow(row)) // Remove linhas de cabeçalho
      .map((row: any, index: number) => {
        try {
          return this.parseRow(row);
        } catch (error) {
          this.logger.warn(`Erro ao processar linha ${index + 1}: ${error.message}`);
          return {} as CreateContactDto;
        }
      })
      .filter((contact) => contact.phone || contact.name);
  }

  private static parseRow(row: any): CreateContactDto {
    const normalizedRow = this.normalizeRowKeys(row);

    // Mapeia colunas comuns (case-insensitive e com variações)
    // Buscar telefone primeiro (prioridade)
    let phone = this.findColumnValue(normalizedRow, [
      'phone',
      'telefone',
      'celular',
      'whatsapp',
      'tel',
      '__empty_5',
    ]);
    
    const name = this.findColumnValue(normalizedRow, [
      'name',
      'nome',
      'n',
      '__empty',
    ]);
    const email = this.findColumnValue(normalizedRow, ['email', 'e-mail', 'email']);
    
    // Buscar CPF - mas verificar se não é telefone
    let cpf = this.findColumnValue(normalizedRow, [
      'cpf',
      '__empty_0',
    ]);
    
    // Se CPF parece ser telefone, trocar com phone se phone estiver vazio
    if (cpf && this.looksLikePhone(cpf)) {
      if (!phone) {
        phone = cpf;
        cpf = '';
      } else {
        // Se ambos existem e CPF parece telefone, manter phone e limpar cpf
        cpf = '';
      }
    }
    
    // Se phone parece ser CPF, trocar
    if (phone && this.looksLikeCPF(phone) && !cpf) {
      cpf = phone;
      phone = '';
    }
    const nasc = this.findColumnValue(normalizedRow, [
      'nasc',
      'nascimento',
      'data nascimento',
      'data de nascimento',
      'birthdate',
      'birth',
      '__empty_1',
      '__empty_2', // Pode estar em diferentes posições
    ]);
    
    // Debug log para NASC (apenas para as primeiras linhas)
    if (nasc) {
      this.logger.debug(`NASC encontrado: "${nasc}"`);
    }
    // Buscar cidade PRIMEIRO para evitar confusão com bairro
    const cidade = this.findColumnValue(normalizedRow, [
      'cidade',
      'city',
      'municipio',
      'município',
    ]);
    
    const bairro = this.findColumnValue(normalizedRow, [
      'bairro',
      'bairro/ vila',
      'bairro/vila',
      'vila',
      'bairro vila',
      '__empty_4',
    ]);
    
    // Se bairro parece ser cidade (nome de cidade conhecido), trocar
    if (bairro && !cidade && this.looksLikeCityName(bairro)) {
      // Não fazer nada, deixar como está - mas vamos verificar depois
    }
    
    const rua = this.findColumnValue(normalizedRow, ['rua', 'street', 'logradouro']);
    const endereco = this.findColumnValue(normalizedRow, [
      'endereco',
      'endereço',
      'address',
      'end',
      '__empty_2',
    ]);
    const numero = this.findColumnValue(normalizedRow, [
      'num',
      'nº',
      'numero',
      'número',
      'n',
      'n°',
      'house number',
      'number',
      '__empty_3',
    ]);
    const lote = this.findColumnValue(normalizedRow, [
      'lote',
      'lot',
      '__empty_6',
    ]);

    // Remove valores marcados como ausentes
    const cleanPhone = this.cleanValue(phone, false);
    const cleanName = this.cleanValue(name, true);
    const cleanEmail = this.cleanValue(email, false);
    const cleanCpf = this.cleanValue(cpf, false);
    // Data de nascimento - não limpar como valor normal, pode ter barras
    const cleanNasc = nasc ? nasc.trim() : undefined;
    const cleanBairro = this.cleanValue(bairro, false);
    const cleanRua = this.cleanValue(rua, false);
    const cleanEndereco = this.cleanValue(endereco, false);
    const cleanNumero = this.cleanValue(numero, false);
    const cleanCidade = this.cleanValue(cidade, false);
    const cleanLote = this.cleanValue(lote, false);

    // Verificar se valores são cabeçalhos
    if (cleanName && this.isHeaderValue(cleanName)) {
      return {} as CreateContactDto; // Retorna vazio se for cabeçalho
    }

    const contact: CreateContactDto = {};

    if (cleanPhone && !this.isHeaderValue(cleanPhone)) {
      contact.phone = this.normalizePhone(cleanPhone);
    }

    if (cleanName && !this.isHeaderValue(cleanName)) {
      contact.name = this.cleanName(cleanName);
    }

    if (cleanEmail && !this.isHeaderValue(cleanEmail)) {
      contact.email = cleanEmail;
    }

    if (cleanCpf && !this.isHeaderValue(cleanCpf)) {
      contact.cpf = this.normalizeCPF(cleanCpf);
    }

    if (cleanNasc && !this.isHeaderValue(cleanNasc)) {
      const normalizedDate = this.normalizeDate(cleanNasc);
      this.logger.debug(`Data: "${cleanNasc}" -> "${normalizedDate}"`);
      if (normalizedDate) {
        contact.nasc = normalizedDate;
      }
    }

    // Limpar prefixos antes de atribuir
    // Se bairro parece ser cidade e cidade está vazio, trocar
    if (cleanBairro && !this.isHeaderValue(cleanBairro)) {
      if (!cleanCidade && this.looksLikeCityName(cleanBairro)) {
        // Bairro parece ser cidade, mover para cidade
        contact.cidade = this.removePrefixes(cleanBairro);
      } else {
        contact.bairro = this.removePrefixes(cleanBairro);
      }
    }

    if (cleanEndereco && !this.isHeaderValue(cleanEndereco)) {
      contact.endereco = this.removePrefixes(cleanEndereco);
    } else if (cleanRua && !this.isHeaderValue(cleanRua)) {
      contact.rua = this.removePrefixes(cleanRua);
    }

    if (cleanNumero && !this.isHeaderValue(cleanNumero)) {
      contact.numero = this.removePrefixes(cleanNumero);
    }

    if (cleanCidade && !this.isHeaderValue(cleanCidade)) {
      contact.cidade = this.removePrefixes(cleanCidade);
    }

    if (cleanLote && !this.isHeaderValue(cleanLote)) {
      contact.lote = cleanLote;
    }

    // Metadata apenas para campos extras não mapeados
    const metadata = this.extractMetadata(normalizedRow, [
      'phone',
      'telefone',
      'celular',
      'whatsapp',
      'tel',
      '__empty_5',
      'name',
      'nome',
      'n',
      '__empty',
      'email',
      'e-mail',
      'cpf',
      '__empty_0',
      'nasc',
      'nascimento',
      'data nascimento',
      'data de nascimento',
      'birthdate',
      'birth',
      'data',
      '__empty_1',
      'bairro',
      'bairro/ vila',
      'bairro/vila',
      'bairro vila',
      'vila',
      '__empty_4',
      'rua',
      'street',
      'logradouro',
      'endereco',
      'endereço',
      'address',
      'end',
      '__empty_2',
      'num',
      'nº',
      'numero',
      'número',
      'n',
      'n°',
      'house number',
      'number',
      '__empty_3',
      'cidade',
      'city',
      'municipio',
      'município',
      'lote',
      'lot',
      '__empty_6',
    ]);

    if (Object.keys(metadata).length > 0) {
      contact.metadata = metadata;
    }

    return contact;
  }

  /**
   * Normaliza as chaves do objeto (remove espaços extras, caracteres especiais)
   */
  private static normalizeRowKeys(row: any): any {
    const normalized: any = {};
    Object.keys(row).forEach((key) => {
      const cleanKey = key
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[\u200B-\u200D\uFEFF]/g, '');
      normalized[cleanKey] = row[key];
    });
    return normalized;
  }

  private static findColumnValue(row: any, possibleKeys: string[]): string {
    // Primeiro, tenta match exato (case-insensitive)
    for (const key of possibleKeys) {
      const foundKey = Object.keys(row).find(
        (k) => k.toLowerCase().trim() === key.toLowerCase().trim(),
      );
      if (foundKey && row[foundKey]) {
        const value = String(row[foundKey]).trim();
        if (value) return value;
      }
    }

    // Se não encontrou, tenta match parcial (contém a palavra)
    for (const key of possibleKeys) {
      const foundKey = Object.keys(row).find((k) => {
        const normalizedK = k.toLowerCase().trim().replace(/[^\w\s]/g, '');
        const normalizedKey = key.toLowerCase().trim();
        return normalizedK.includes(normalizedKey) || normalizedKey.includes(normalizedK);
      });
      if (foundKey && row[foundKey]) {
        const value = String(row[foundKey]).trim();
        if (value) return value;
      }
    }

    return '';
  }

  /**
   * Remove prefixos comuns (BAIRRO:, RUA:, Nº, etc)
   */
  private static removePrefixes(value: string): string {
    if (!value) return value;
    
    let cleaned = value.trim();
    
    // Remove prefixos comuns
    cleaned = cleaned.replace(/^(BAIRRO\s*:?\s*)/i, '');
    cleaned = cleaned.replace(/^(RUA\s*:?\s*)/i, '');
    cleaned = cleaned.replace(/^(ENDEREÇO\s*:?\s*)/i, '');
    cleaned = cleaned.replace(/^(ENDERECO\s*:?\s*)/i, '');
    cleaned = cleaned.replace(/^(N[º°]?\s*:?\s*)/i, '');
    cleaned = cleaned.replace(/^(NUMERO\s*:?\s*)/i, '');
    cleaned = cleaned.replace(/^(NÚMERO\s*:?\s*)/i, '');
    
    return cleaned.trim();
  }

  /**
   * Remove valores marcados como ausentes (***, vazio, etc)
   */
  private static cleanValue(
    value: string,
    allowSpecialChars: boolean = false,
  ): string | undefined {
    if (!value) return undefined;
    
    let cleaned = value.trim();
    cleaned = cleaned.replace(/[\u200B-\u200D\uFEFF]/g, '');
    
    if (
      cleaned === '***' ||
      cleaned === '' ||
      cleaned.toLowerCase() === 'n/a' ||
      cleaned.toLowerCase() === 'na' ||
      cleaned.toLowerCase() === 's/n' ||
      cleaned.toLowerCase() === 'sn' ||
      cleaned === '-' ||
      cleaned === '_'
    ) {
      return undefined;
    }

    if (!allowSpecialChars) {
      if (!/[a-zA-Z0-9]/.test(cleaned)) {
        return undefined;
      }
    }

    return cleaned;
  }

  /**
   * Verifica se um valor parece ser um telefone (tem parênteses, hífen, etc)
   */
  private static looksLikePhone(value: string): boolean {
    if (!value) return false;
    const cleaned = value.trim();
    // Telefone geralmente tem parênteses, hífen, ou começa com + ou (94)
    return /[()\-]/.test(cleaned) || cleaned.startsWith('+') || /^\(\d{2}\)/.test(cleaned);
  }

  /**
   * Verifica se um valor parece ser um CPF (só números, pontos e hífens, 11 dígitos)
   */
  private static looksLikeCPF(value: string): boolean {
    if (!value) return false;
    const cleaned = value.replace(/[.\-]/g, '');
    // CPF tem 11 dígitos
    return /^\d{11}$/.test(cleaned);
  }

  /**
   * Verifica se um valor parece ser um nome de cidade (tem palavras comuns de cidade)
   */
  private static looksLikeCityName(value: string): boolean {
    if (!value) return false;
    const upper = value.toUpperCase();
    // Nomes de cidade geralmente têm palavras como "DO", "DA", "DE", "PARÁ", "GOIÁS", etc
    // Ou são nomes compostos longos
    return upper.includes(' DO ') || upper.includes(' DA ') || upper.includes(' DE ') ||
           upper.includes('PARÁ') || upper.includes('GOIÁS') || upper.includes('MARANHÃO') ||
           upper.split(' ').length >= 2;
  }

  /**
   * Limpa nome removendo caracteres especiais do início
   */
  private static cleanName(name: string): string {
    if (!name) return '';
    let cleaned = name.trim().replace(/^[•+\-_■\s]+/, '');
    cleaned = cleaned.replace(/[\u200B-\u200D\uFEFF]/g, '');
    return cleaned.trim();
  }

  /**
   * Normaliza CPF removendo formatação
   */
  private static normalizeCPF(cpf: string): string {
    if (!cpf) return '';
    return cpf.replace(/[.\-]/g, '');
  }

  /**
   * Converte número serial do Excel para data
   * Excel armazena datas como número de dias desde 1/1/1900 (com bug do ano 1900 bissexto)
   */
  private static excelSerialToDate(serial: number): string | undefined {
    if (serial < 1 || serial > 2958465) { // Limite até ano 9999
      return undefined;
    }
    
    // Excel tem um bug: considera 1900 como ano bissexto (29/02/1900 não existiu)
    // Dias até 60 (28/02/1900) não precisam de ajuste, depois de 60 subtrair 1
    const adjustedSerial = serial > 60 ? serial - 1 : serial;
    
    // Data base: 1/1/1900 = dia 1
    const baseDate = new Date(1900, 0, 1);
    baseDate.setDate(baseDate.getDate() + adjustedSerial - 1);
    
    const year = baseDate.getFullYear();
    const month = String(baseDate.getMonth() + 1).padStart(2, '0');
    const day = String(baseDate.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  }

  /**
   * Normaliza data de nascimento para formato ISO (YYYY-MM-DD)
   */
  private static normalizeDate(date: string): string | undefined {
    if (!date) return undefined;

    const cleaned = date.trim();

    // Verificar se é número serial do Excel (ex: 34592, 26377)
    const serialNumber = parseInt(cleaned, 10);
    if (!isNaN(serialNumber) && /^\d+$/.test(cleaned) && serialNumber > 100 && serialNumber < 100000) {
      const converted = this.excelSerialToDate(serialNumber);
      if (converted) {
        this.logger.debug(`Data serial ${cleaned} -> ${converted}`);
        return converted;
      }
    }

    // Formato DD/MM/YYYY -> YYYY-MM-DD
    const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    let match = cleaned.match(ddmmyyyy);
    if (match) {
      const [, day, month, year] = match;
      return `${year}-${month}-${day}`;
    }

    // Formato D/M/YYYY ou DD/M/YYYY ou D/MM/YYYY -> YYYY-MM-DD (assume DD/MM/YYYY para Brasil)
    const dmyyyy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
    match = cleaned.match(dmyyyy);
    if (match) {
      const [, day, month, year] = match;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    // Formato M/D/YY ou D/M/YY (ano de 2 dígitos) -> YYYY-MM-DD
    const dmyy = /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/;
    match = cleaned.match(dmyy);
    if (match) {
      const [, day, month, year] = match;
      // Assumir anos 00-30 como 2000-2030, 31-99 como 1931-1999
      const fullYear = parseInt(year) <= 30 ? 2000 + parseInt(year) : 1900 + parseInt(year);
      return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    // Se já estiver no formato YYYY-MM-DD, retorna como está
    const yyyymmdd = /^\d{4}-\d{2}-\d{2}$/;
    if (cleaned.match(yyyymmdd)) {
      return cleaned;
    }

    // Se não conseguiu normalizar, retorna undefined
    this.logger.warn(`Data não reconhecida: ${date}`);
    return undefined;
  }

  private static normalizePhone(phone: string): string {
    if (!phone) return '';

    // Remover prefixos primeiro
    let normalized = phone.trim();
    
    // Remover todos os caracteres não numéricos exceto +
    normalized = normalized.replace(/[\s\(\)\-]/g, '');

    if (!normalized.startsWith('+')) {
      const numbers = normalized.replace(/\D/g, '');

      if (numbers.startsWith('0')) {
        normalized = numbers.substring(1);
      } else {
        normalized = numbers;
      }

      // Formato (94)99296-9373 -> 94992969373 (11 dígitos com DDD 94)
      if (normalized.length === 11 && normalized.startsWith('94')) {
        normalized = '+55' + normalized;
      } else if (normalized.length === 11 && normalized.startsWith('11')) {
        normalized = '+55' + normalized;
      } else if (normalized.length === 10) {
        // Assumir DDD 11 para números de 10 dígitos
        normalized = '+5511' + normalized;
      } else if (normalized.length === 13 && normalized.startsWith('5594')) {
        normalized = '+' + normalized;
      } else if (normalized.length === 12 && normalized.startsWith('5594')) {
        normalized = '+' + normalized;
      } else if (!normalized.startsWith('55')) {
        // Adicionar código do país se não tiver
        normalized = '+55' + normalized;
      } else {
        normalized = '+' + normalized;
      }
    }

    return normalized;
  }

  private static extractMetadata(
    row: any,
    excludeKeys: string[],
  ): Record<string, any> {
    const metadata: Record<string, any> = {};

    Object.keys(row).forEach((key) => {
      const lowerKey = key.toLowerCase().trim();
      const shouldExclude = excludeKeys.some((exclude) => {
        const normalizedExclude = exclude.toLowerCase().trim();
        return (
          lowerKey === normalizedExclude ||
          lowerKey.includes(normalizedExclude) ||
          normalizedExclude.includes(lowerKey)
        );
      });

      if (!shouldExclude && row[key]) {
        const cleaned = this.cleanValue(String(row[key]), false);
        if (cleaned && !this.isHeaderValue(cleaned)) {
          metadata[key] = cleaned;
        }
      }
    });

    return Object.keys(metadata).length > 0 ? metadata : undefined;
  }
}
