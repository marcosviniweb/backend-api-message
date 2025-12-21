# 📄 Importação de Contatos via Excel/CSV

## ✅ Funcionalidade Implementada

Agora é possível importar contatos através de arquivos **Excel (.xlsx, .xls)** ou **CSV**!

---

## 📋 Formatos Suportados

### Excel
- `.xlsx` (Excel 2007+)
- `.xls` (Excel 97-2003)

### CSV
- `.csv` (valores separados por vírgula)

---

## 📊 Formato do Arquivo

### Colunas Aceitas (Case-Insensitive)

| Coluna | Sinônimos | Obrigatório | Descrição |
|--------|-----------|-------------|-----------|
| **Telefone** | `phone`, `telefone`, `celular`, `whatsapp` | ❌ Não* | Formato: (94)99999-9999 ou +5594999999999 |
| **Nome** | `name`, `nome` | ❌ Não* | Nome completo |
| **Email** | `email`, `e-mail` | ❌ Não | Email válido |
| **CPF** | `cpf` | ❌ Não | Formato: XXX.XXX.XXX-XX ou apenas números |
| **Nascimento** | `nasc`, `nascimento`, `data nascimento`, `data de nascimento`, `birthdate`, `birth` | ❌ Não | Formato: DD/MM/YYYY |
| **Bairro** | `bairro`, `bairro/ vila`, `bairro/vila`, `vila` | ❌ Não | Bairro ou vila |
| **Rua** | `rua`, `street`, `logradouro` | ❌ Não | Nome da rua |
| **Endereço** | `endereco`, `endereço`, `address` | ❌ Não | Endereço completo (alternativo a rua) |
| **Número** | `num`, `nº`, `numero`, `número`, `n`, `n°`, `house number` | ❌ Não | Número da casa |
| **Cidade** | `cidade`, `city`, `municipio` | ❌ Não | Nome da cidade |
| **Lote** | `lote`, `lot` | ❌ Não | Número do lote |

\* **Pelo menos telefone OU nome deve estar presente**

### Valores Ausentes

O sistema ignora automaticamente valores marcados como:
- `***`
- `S/N` ou `s/n` (Sem Número)
- Campos vazios
- `N/A` ou `na`

### Exemplo de Arquivo CSV - Formato 1

```csv
NOME,TELEFONE,BAIRRO/ VILA,RUA,Nº,CIDADE
ADÃO BANDEIRA DOS SANTOS,(94)99296-9373,BAIRRO: RIO VERDE,RUA: RIO VERDE,Nº 56,GOIANÉSIA DO PARÁ
ALAN DA SILVA SÁ,(94) 98412-2572,***,***,***,GOIANÉSIA DO PARÁ
```

### Exemplo de Arquivo CSV - Formato 2 (RENDA MAIS)

```csv
NOME,CPF,NASC,ENDEREÇO,NUM,BAIRRO,TELEFONE,LOTE
ALZENIRA RODRIGUES MENDES,363.325.002-63,01/03/1963,RUA MARIA CICERA,235,BEIRA RIO,(94)991219531,1
ERENITA BARBOSA,949.874.672-01,17/10/2004,TRAV AMAZONAS,27,GETAT,94 981251209,2
```

### Exemplo de Arquivo Excel

| NOME | CPF | NASC | ENDEREÇO | NUM | BAIRRO | TELEFONE | LOTE |
|------|-----|------|----------|-----|--------|----------|------|
| ALZENIRA RODRIGUES MENDES | 363.325.002-63 | 01/03/1963 | RUA MARIA CICERA | 235 | BEIRA RIO | (94)991219531 | 1 |
| ERENITA BARBOSA | 949.874.672-01 | 17/10/2004 | TRAV AMAZONAS | 27 | GETAT | 94 981251209 | 2 |

---

## 🔌 Endpoint de Importação

### Upload de Arquivo

**Endpoint**: `POST /contacts/import/file`

**Content-Type**: `multipart/form-data`

**Campo**: `file` (arquivo Excel ou CSV)

**Autenticação**: ✅ JWT obrigatório

**Limite**: 10MB por arquivo

---

## 📝 Exemplos de Uso

### cURL

```bash
curl -X POST http://localhost:3000/contacts/import/file \
  -H "Authorization: Bearer SEU_TOKEN" \
  -F "file=@contatos.xlsx"
```

### JavaScript (Fetch)

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);

fetch('http://localhost:3000/contacts/import/file', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer SEU_TOKEN'
  },
  body: formData
})
.then(response => response.json())
.then(data => console.log(data));
```

---

## 📤 Resposta da API

### Sucesso

```json
{
  "success": 20,
  "failed": 2,
  "errors": [
    {
      "phone": "+5594999999999",
      "name": "João Silva",
      "error": "Telefone já cadastrado"
    }
  ]
}
```

---

## 🔄 Normalização Automática

### Telefone

O sistema normaliza automaticamente os telefones:

| Input | Normalizado |
|-------|-------------|
| `(94)99999-9999` | `+5594999999999` |
| `94 99999-9999` | `+5594999999999` |
| `94999999999` | `+5594999999999` |
| `5594999999999` | `+5594999999999` |

**Regras**:
- Remove espaços, parênteses e hífens
- Adiciona código do país (+55) se não tiver
- Formato final: E.164 (`+5594999999999`)

### CPF

O sistema normaliza CPF removendo formatação:

| Input | Normalizado |
|-------|-------------|
| `363.325.002-63` | `36332500263` |
| `36332500263` | `36332500263` |

**Armazenado**: Apenas números (sem pontos e hífen)

### Data de Nascimento

O sistema converte para formato ISO:

| Input | Normalizado |
|-------|-------------|
| `01/03/1963` | `1963-03-01` |
| `17/10/2004` | `2004-10-17` |
| `1963-03-01` | `1963-03-01` (mantém) |

**Formato final**: `YYYY-MM-DD` (ISO 8601)

### Campos de Endereço

- Remove prefixos como "BAIRRO:", "RUA:", "Nº", "COMUNIDADE:"
- Remove valores marcados como `***` ou `S/N`
- Armazena no campo `metadata` do contato

---

## 📊 Estrutura de Dados

### Campos Principais

```json
{
  "phone": "+5594999999999",
  "name": "ALZENIRA RODRIGUES MENDES",
  "email": "alzenira@email.com"
}
```

### Campos Adicionais (Metadata)

Todos os campos adicionais são armazenados no `metadata`:

```json
{
  "phone": "+5594999999999",
  "name": "ALZENIRA RODRIGUES MENDES",
  "metadata": {
    "cpf": "36332500263",
    "nasc": "1963-03-01",
    "bairro": "BEIRA RIO",
    "endereco": "RUA MARIA CICERA",
    "numero": "235",
    "cidade": "GOIANÉSIA DO PARÁ",
    "lote": "1"
  }
}
```

---

## ⚠️ Validações

### Arquivo
- ✅ Formato: CSV, XLSX ou XLS
- ✅ Tamanho máximo: 10MB
- ✅ Deve conter pelo menos 1 linha de dados válidos

### Dados
- ✅ Pelo menos telefone OU nome deve estar presente
- ✅ Telefone único (se fornecido)
- ✅ Email válido (se fornecido)
- ✅ CPF no formato correto (se fornecido)
- ✅ Data de nascimento no formato DD/MM/YYYY (se fornecido)
- ✅ Duplicatas são removidas automaticamente
- ✅ Valores `***` e `S/N` são ignorados

---

## 🚀 Performance

- **Processamento**: Em lotes de 100 contatos
- **Duplicatas**: Removidas automaticamente antes de processar
- **Queries**: Otimizadas (batch queries)
- **Tempo estimado**: ~2-5 segundos para 1000 contatos

---

## 📌 Observações

1. **Arquivo Temporário**: O arquivo é removido automaticamente após processamento
2. **Duplicatas**: Telefones duplicados no arquivo são removidos antes de processar
3. **Já Cadastrados**: Contatos já existentes são ignorados (não geram erro)
4. **Case-Insensitive**: Nomes de colunas não diferenciam maiúsculas/minúsculas
5. **Primeira Planilha**: No Excel, apenas a primeira planilha é processada
6. **Campos Opcionais**: Todos os campos são opcionais, exceto que pelo menos telefone OU nome deve estar presente
7. **Valores Ausentes**: `***`, `S/N` e campos vazios são automaticamente ignorados
8. **Endereço vs Rua**: Se ambos existirem, `endereco` tem prioridade sobre `rua`
9. **CPF**: Armazenado apenas com números (sem formatação)
10. **Data**: Convertida automaticamente para formato ISO (YYYY-MM-DD)

---

## 🔄 Comparação: JSON vs Arquivo

| Método | Endpoint | Formato | Uso |
|--------|----------|---------|-----|
| **JSON** | `POST /contacts/import` | JSON array | API/Integração |
| **Arquivo** | `POST /contacts/import/file` | Excel/CSV | Interface Web |

Ambos os métodos estão disponíveis e funcionam da mesma forma!

---

## ✅ Checklist

- [x] Suporte a Excel (.xlsx, .xls)
- [x] Suporte a CSV
- [x] Normalização automática de telefone
- [x] Normalização de CPF
- [x] Conversão de data de nascimento
- [x] Validação de formato
- [x] Validação de tamanho (10MB)
- [x] Remoção de duplicatas
- [x] Campos opcionais (telefone, nome, CPF, nascimento, endereço, lote)
- [x] Ignorar valores `***` e `S/N`
- [x] Suporte a campos de endereço (bairro, rua, endereço, número, cidade)
- [x] Suporte a CPF e data de nascimento
- [x] Suporte a lote
- [x] Relatório detalhado de erros
- [x] Limpeza automática de arquivos temporários
- [x] Processamento em batch
