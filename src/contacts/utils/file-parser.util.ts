import * as xlsx from 'xlsx';
import * as fs from 'fs';
import { parse } from 'csv-parse/sync';
import { CreateContactDto } from '../dto/create-contact.dto';

export class FileParserUtil {
  static async parseExcel(filePath: string): Promise<CreateContactDto[]> {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    return data.map((row: any) => {
      // Mapeia colunas comuns (case-insensitive)
      const phone = this.findColumnValue(row, ['phone', 'telefone', 'celular', 'whatsapp']);
      const name = this.findColumnValue(row, ['name', 'nome', 'name']);
      const email = this.findColumnValue(row, ['email', 'e-mail', 'email']);

      return {
        phone: this.normalizePhone(phone),
        name: name || '',
        email: email || undefined,
        metadata: this.extractMetadata(row, ['phone', 'telefone', 'celular', 'whatsapp', 'name', 'nome', 'email', 'e-mail']),
      } as CreateContactDto;
    });
  }

  static async parseCSV(filePath: string): Promise<CreateContactDto[]> {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    return records.map((row: any) => {
      const phone = this.findColumnValue(row, ['phone', 'telefone', 'celular', 'whatsapp']);
      const name = this.findColumnValue(row, ['name', 'nome', 'name']);
      const email = this.findColumnValue(row, ['email', 'e-mail', 'email']);

      return {
        phone: this.normalizePhone(phone),
        name: name || '',
        email: email || undefined,
        metadata: this.extractMetadata(row, ['phone', 'telefone', 'celular', 'whatsapp', 'name', 'nome', 'email', 'e-mail']),
      } as CreateContactDto;
    });
  }

  private static findColumnValue(row: any, possibleKeys: string[]): string {
    for (const key of possibleKeys) {
      // Case-insensitive search
      const foundKey = Object.keys(row).find(
        (k) => k.toLowerCase().trim() === key.toLowerCase().trim(),
      );
      if (foundKey && row[foundKey]) {
        return String(row[foundKey]).trim();
      }
    }
    return '';
  }

  private static normalizePhone(phone: string): string {
    if (!phone) return '';
    
    // Remove espaços e caracteres especiais, mantém apenas números e +
    let normalized = phone.trim().replace(/\s+/g, '');
    
    // Se não começa com +, adiciona +55 (Brasil)
    if (!normalized.startsWith('+')) {
      // Remove caracteres não numéricos
      const numbers = normalized.replace(/\D/g, '');
      
      // Se começa com 0, remove
      if (numbers.startsWith('0')) {
        normalized = numbers.substring(1);
      } else {
        normalized = numbers;
      }
      
      // Adiciona código do país se não tiver
      if (normalized.length === 11 && normalized.startsWith('11')) {
        // Formato brasileiro: 11999999999 -> +5511999999999
        normalized = '+55' + normalized;
      } else if (normalized.length === 10) {
        // Formato brasileiro sem DDD: 999999999 -> +5511999999999
        normalized = '+5511' + normalized;
      } else if (!normalized.startsWith('55')) {
        normalized = '+55' + normalized;
      } else {
        normalized = '+' + normalized;
      }
    }
    
    return normalized;
  }

  private static extractMetadata(row: any, excludeKeys: string[]): Record<string, any> {
    const metadata: Record<string, any> = {};
    
    Object.keys(row).forEach((key) => {
      const lowerKey = key.toLowerCase().trim();
      const shouldExclude = excludeKeys.some(
        (exclude) => exclude.toLowerCase().trim() === lowerKey,
      );
      
      if (!shouldExclude && row[key]) {
        metadata[key] = row[key];
      }
    });
    
    return Object.keys(metadata).length > 0 ? metadata : undefined;
  }
}
