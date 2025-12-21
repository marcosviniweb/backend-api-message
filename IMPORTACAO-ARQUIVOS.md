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

| Coluna | Sinônimos | Obrigatório |
|--------|-----------|-------------|
| **Telefone** | `phone`, `telefone`, `celular`, `whatsapp` | ✅ Sim |
| **Nome** | `name`, `nome` | ✅ Sim |
| **Email** | `email`, `e-mail` | ❌ Não |

### Exemplo de Arquivo CSV

```csv
phone,telefone,name,nome,email
+5511999999999,,João Silva,,joao@email.com
,+5511888888888,Maria Santos,,maria@email.com
```

### Exemplo de Arquivo Excel

| phone | name | email |
|-------|------|-------|
| +5511999999999 | João Silva | joao@email.com |
| +5511888888888 | Maria Santos | maria@email.com |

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

### Postman

1. Método: `POST`
2. URL: `http://localhost:3000/contacts/import/file`
3. Headers: `Authorization: Bearer SEU_TOKEN`
4. Body: `form-data`
5. Key: `file` (tipo: File)
6. Value: Selecione o arquivo Excel/CSV

---

## 📤 Resposta da API

### Sucesso

```json
{
  "success": 95,
  "failed": 5,
  "errors": [
    {
      "phone": "+5511999999999",
      "error": "Telefone já cadastrado"
    },
    {
      "phone": "+5511888888888",
      "error": "Telefone já cadastrado"
    }
  ]
}
```

### Erro - Arquivo Inválido

```json
{
  "statusCode": 400,
  "message": "Formato de arquivo não suportado. Use CSV ou Excel (.xlsx, .xls)",
  "error": "Bad Request"
}
```

### Erro - Arquivo Vazio

```json
{
  "statusCode": 400,
  "message": "Arquivo vazio ou sem dados válidos",
  "error": "Bad Request"
}
```

---

## 🔄 Normalização Automática

### Telefone

O sistema normaliza automaticamente os telefones:

| Input | Normalizado |
|-------|-------------|
| `11999999999` | `+5511999999999` |
| `(11) 99999-9999` | `+5511999999999` |
| `+55 11 99999-9999` | `+5511999999999` |
| `11 99999-9999` | `+5511999999999` |

**Regras**:
- Remove espaços e caracteres especiais
- Adiciona código do país (+55) se não tiver
- Formato final: E.164 (`+5511999999999`)

---

## 📊 Metadata Customizada

Colunas que não são `phone`, `telefone`, `celular`, `whatsapp`, `name`, `nome`, `email` ou `e-mail` são armazenadas como **metadata**:

### Exemplo

**Arquivo**:
```csv
phone,name,cidade,cargo,empresa
+5511999999999,João Silva,São Paulo,Gerente,Empresa XYZ
```

**Resultado**:
```json
{
  "phone": "+5511999999999",
  "name": "João Silva",
  "metadata": {
    "cidade": "São Paulo",
    "cargo": "Gerente",
    "empresa": "Empresa XYZ"
  }
}
```

---

## ⚠️ Validações

### Arquivo
- ✅ Formato: CSV, XLSX ou XLS
- ✅ Tamanho máximo: 10MB
- ✅ Deve conter pelo menos 1 linha de dados

### Dados
- ✅ Telefone obrigatório
- ✅ Nome obrigatório
- ✅ Email opcional
- ✅ Telefone único (duplicatas são ignoradas)
- ✅ Formato E.164 para telefone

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
- [x] Validação de formato
- [x] Validação de tamanho (10MB)
- [x] Remoção de duplicatas
- [x] Metadata customizada
- [x] Relatório detalhado de erros
- [x] Limpeza automática de arquivos temporários
- [x] Processamento em batch

