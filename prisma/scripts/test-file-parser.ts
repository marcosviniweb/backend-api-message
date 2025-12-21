import * as xlsx from 'xlsx';
import * as path from 'path';
import * as fs from 'fs';

// Encontrar o arquivo mais recente na pasta uploads
const uploadsDir = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  console.log('Pasta uploads não encontrada');
  process.exit(1);
}

const files = fs.readdirSync(uploadsDir)
  .filter(f => f.endsWith('.xlsx') || f.endsWith('.xls') || f.endsWith('.csv'))
  .map(f => ({
    name: f,
    time: fs.statSync(path.join(uploadsDir, f)).mtime.getTime()
  }))
  .sort((a, b) => b.time - a.time);

if (files.length === 0) {
  console.log('Nenhum arquivo Excel/CSV encontrado em uploads/');
  process.exit(1);
}

const filePath = path.join(uploadsDir, files[0].name);
console.log(`Analisando arquivo: ${filePath}\n`);

const workbook = xlsx.readFile(filePath);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Ler dados
const data = xlsx.utils.sheet_to_json(worksheet, {
  defval: '',
  raw: false,
});

console.log('=== COLUNAS DETECTADAS ===');
if (data.length > 0) {
  const keys = Object.keys(data[0]);
  keys.forEach((key, i) => {
    console.log(`${i}: "${key}"`);
  });
}

console.log('\n=== PRIMEIRAS 5 LINHAS ===');
data.slice(0, 5).forEach((row: any, index) => {
  console.log(`\n--- Linha ${index + 1} ---`);
  Object.entries(row).forEach(([key, value]) => {
    console.log(`  ${key}: "${value}"`);
  });
});

// Verificar especificamente a coluna NASC
console.log('\n=== VALORES DA COLUNA NASC ===');
const nascValues: string[] = [];
data.slice(0, 10).forEach((row: any, index) => {
  // Buscar coluna que contenha "nasc"
  const nascKey = Object.keys(row).find(k => 
    k.toLowerCase().includes('nasc') || 
    k.toLowerCase().includes('nascimento') ||
    k.toLowerCase().includes('data')
  );
  
  if (nascKey) {
    nascValues.push(row[nascKey]);
    console.log(`Linha ${index + 1}: "${nascKey}" = "${row[nascKey]}"`);
  } else {
    console.log(`Linha ${index + 1}: Coluna NASC não encontrada`);
    console.log(`  Colunas disponíveis: ${Object.keys(row).join(', ')}`);
  }
});

// Testar normalização de data
console.log('\n=== TESTE DE NORMALIZAÇÃO DE DATA ===');
function normalizeDate(date: string): string | undefined {
  if (!date) return undefined;

  const cleaned = date.trim();

  // Formato DD/MM/YYYY -> YYYY-MM-DD
  const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  let match = cleaned.match(ddmmyyyy);
  if (match) {
    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
  }

  // Formato M/D/YYYY ou D/M/YYYY -> YYYY-MM-DD
  const mddyyyy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
  match = cleaned.match(mddyyyy);
  if (match) {
    const [, first, second, year] = match;
    // Assumir DD/MM/YYYY para Brasil
    return `${year}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`;
  }

  return undefined;
}

nascValues.forEach(value => {
  const normalized = normalizeDate(value);
  console.log(`"${value}" -> "${normalized || 'NÃO NORMALIZADO'}"`);
});

