# Banco de Dados — Portal de Transparência Municipal

Este diretório contém o schema MySQL, os seeds de dados iniciais e os testes de fumaça do banco de dados do Portal de Transparência Municipal.

## Estrutura

```
database/
├── schema.sql                    # Schema completo do banco de dados
├── seeds/
│   ├── fetch_municipios.py       # Script para buscar municípios da API do IBGE
│   ├── seed_municipios.sql       # Seed de municípios (placeholder — gere com o script)
│   ├── seed_indicadores.sql      # Seed de indicadores iniciais (23 indicadores)
│   └── README.md                 # Instruções detalhadas sobre os seeds
├── tests/
│   ├── smoke_test.sql            # Smoke tests em SQL puro
│   └── smoke_test.py             # Smoke tests programáticos (PASS/FAIL)
└── README.md                     # Este arquivo
```

---

## Pré-requisitos

- **MySQL 8.0** ou superior
- **Python 3.10** ou superior (para os scripts de seed e testes)
- Pacote Python `mysql-connector-python`:
  ```bash
  pip install mysql-connector-python
  ```

---

## Configuração Completa (Passo a Passo)

### Passo 1 — Criar o schema

Execute o arquivo `schema.sql` para criar o banco de dados e todas as tabelas:

```bash
mysql -h localhost -P 3306 -u root -p < database/schema.sql
```

Isso criará:
- O banco de dados `portal_transparencia` (se não existir)
- As tabelas: `municipios`, `indicadores`, `fatos_indicadores`, `etl_quarentena`, `etl_execucoes`
- Todos os índices, foreign keys e constraints de unicidade

### Passo 2 — Gerar o seed completo de municípios

O arquivo `seed_municipios.sql` incluído é apenas um placeholder com uma amostra. Para gerar o arquivo completo com todos os **5.570 municípios brasileiros**:

```bash
python database/seeds/fetch_municipios.py
```

O script busca os dados diretamente da API do IBGE e gera o arquivo `seed_municipios.sql` com INSERTs em lotes de 100 registros.

> **Requisito:** Conexão com a internet para acessar `https://servicodados.ibge.gov.br`.

### Passo 3 — Aplicar os seeds

```bash
# Seed de municípios (5.570 registros)
mysql -u root -p portal_transparencia < database/seeds/seed_municipios.sql

# Seed de indicadores (23 indicadores em 4 categorias)
mysql -u root -p portal_transparencia < database/seeds/seed_indicadores.sql
```

### Passo 4 — Executar os smoke tests

```bash
# Opção 1: Smoke tests programáticos (recomendado — exibe PASS/FAIL por verificação)
DB_HOST=localhost \
DB_PORT=3306 \
DB_USER=root \
DB_PASSWORD=sua_senha \
DB_NAME=portal_transparencia \
    python database/tests/smoke_test.py

# Opção 2: Smoke tests em SQL puro
mysql -u root -p portal_transparencia < database/tests/smoke_test.sql
```

---

## Schema do Banco de Dados

### Tabelas

| Tabela | Descrição | Chave Primária |
|---|---|---|
| `municipios` | Dimensão principal — todos os municípios brasileiros | `codigo_ibge` (CHAR(7)) |
| `indicadores` | Dimensão — metadados dos indicadores públicos | `id` (INT AUTO_INCREMENT) |
| `fatos_indicadores` | Fatos — série histórica de valores por município/indicador/ano | `id` (BIGINT AUTO_INCREMENT) |
| `etl_quarentena` | Registros rejeitados pelo ETL para análise posterior | `id` (BIGINT AUTO_INCREMENT) |
| `etl_execucoes` | Log de execuções do pipeline ETL | `id` (BIGINT AUTO_INCREMENT) |

### Princípio Arquitetural

O **Código IBGE de 7 dígitos** (`codigo_ibge`) é a única chave relacional do sistema:
- É a **chave primária** de `municipios`
- É a **chave estrangeira** em `fatos_indicadores` referenciando `municipios`
- O nome do município é usado apenas para busca textual e exibição, nunca como chave em joins

### Constraints e Índices em `fatos_indicadores`

| Constraint/Índice | Colunas | Propósito |
|---|---|---|
| `PRIMARY KEY` | `id` | Identificador único do registro |
| `UNIQUE KEY uq_fato` | `(codigo_ibge, indicador_id, ano)` | Garante unicidade da série histórica |
| `INDEX idx_ibge_ano` | `(codigo_ibge, ano)` | Otimiza consultas de série histórica |
| `FK fk_fatos_municipio` | `codigo_ibge → municipios(codigo_ibge)` | Integridade referencial |
| `FK fk_fatos_indicador` | `indicador_id → indicadores(id)` | Integridade referencial |

---

## Smoke Tests

O script `database/tests/smoke_test.py` executa **9 verificações** e imprime PASS/FAIL para cada uma:

| # | Verificação |
|---|---|
| 1 | Todas as 5 tabelas existem |
| 2 | Chaves primárias estão corretamente definidas em todas as tabelas |
| 3 | Foreign keys em `fatos_indicadores` referenciam `municipios` e `indicadores` |
| 4 | UNIQUE KEY `uq_fato(codigo_ibge, indicador_id, ano)` existe |
| 5 | INDEX `idx_ibge_ano(codigo_ibge, ano)` existe |
| 6 | Tabela `municipios` tem registros (seed aplicado) |
| 7 | Tabela `indicadores` tem registros em todas as 4 categorias |
| 8 | Inserção duplicada em `fatos_indicadores` é rejeitada (constraint `uq_fato`) |
| 9 | Inserção com `codigo_ibge` inexistente é rejeitada (foreign key constraint) |

O script sai com código `0` se todas as verificações passarem, ou `1` se qualquer verificação falhar.

---

## Variáveis de Ambiente

O script `smoke_test.py` usa as seguintes variáveis de ambiente para conexão:

| Variável | Padrão | Descrição |
|---|---|---|
| `DB_HOST` | `localhost` | Host do servidor MySQL |
| `DB_PORT` | `3306` | Porta do servidor MySQL |
| `DB_USER` | *(obrigatório)* | Usuário do MySQL |
| `DB_PASSWORD` | *(obrigatório)* | Senha do MySQL |
| `DB_NAME` | `portal_transparencia` | Nome do banco de dados |

---

## Indicadores Incluídos no Seed

O `seed_indicadores.sql` inclui **23 indicadores** distribuídos nas quatro categorias do portal:

### Educação (6 indicadores) — Fontes: IBGE/Censo, INEP
- Taxa de Alfabetização
- Taxa de Escolarização Líquida no Ensino Fundamental
- IDEB — Anos Iniciais do Ensino Fundamental
- IDEB — Anos Finais do Ensino Fundamental
- Taxa de Distorção Idade-Série no Ensino Fundamental
- Média de Anos de Estudo da População Adulta

### Saúde (6 indicadores) — Fonte: DATASUS
- Taxa de Mortalidade Infantil
- Cobertura de Atenção Básica
- Leitos Hospitalares por 1.000 Habitantes
- Taxa de Mortalidade por Doenças Cardiovasculares
- Cobertura Vacinal — Tetravalente/Pentavalente
- Taxa de Internações por Condições Sensíveis à Atenção Básica

### Segurança (5 indicadores) — Fonte: SINESP
- Taxa de Homicídios
- Taxa de Roubos
- Taxa de Furtos
- Taxa de Estupros
- Taxa de Crimes Violentos Letais Intencionais (CVLI)

### Saneamento (6 indicadores) — Fonte: SNIS
- Cobertura de Abastecimento de Água
- Cobertura de Esgotamento Sanitário
- Cobertura de Coleta de Resíduos Sólidos
- Índice de Tratamento de Esgoto
- Perdas de Água na Distribuição
- Cobertura de Destinação Adequada de Resíduos Sólidos
