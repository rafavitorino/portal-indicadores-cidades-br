# Seeds do Banco de Dados

Este diretório contém os scripts de seed para popular o banco de dados do Portal de Transparência Municipal com os dados iniciais necessários.

## Pré-requisitos

- Python 3.10 ou superior
- Acesso à internet (para o script de fetch de municípios)
- MySQL 8.0 ou superior com o schema já criado (`database/schema.sql`)

## Arquivos

| Arquivo | Descrição |
|---|---|
| `fetch_municipios.py` | Script Python que busca os municípios na API do IBGE e gera o `seed_municipios.sql` |
| `seed_municipios.sql` | Seed de municípios (placeholder — gere o completo com o script acima) |
| `seed_indicadores.sql` | Seed com os metadados dos indicadores iniciais (23 indicadores em 4 categorias) |

---

## Passo 1 — Gerar o seed completo de municípios

O arquivo `seed_municipios.sql` incluído neste repositório contém apenas uma amostra de municípios. Para gerar o arquivo completo com todos os **5.570 municípios brasileiros**, execute:

```bash
python database/seeds/fetch_municipios.py
```

O script irá:
1. Conectar à API do IBGE: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios`
2. Baixar todos os municípios com seus códigos IBGE, nomes e siglas de estado
3. Gerar o arquivo `database/seeds/seed_municipios.sql` com INSERTs em lotes de 100 registros

> **Nota:** O script requer conexão com a internet. Em caso de falha de rede, verifique sua conexão e tente novamente.

---

## Passo 2 — Aplicar o schema (se ainda não foi feito)

```bash
mysql -u <usuario> -p < database/schema.sql
```

Ou, se preferir especificar o host:

```bash
mysql -h <host> -P <porta> -u <usuario> -p < database/schema.sql
```

---

## Passo 3 — Aplicar o seed de municípios

```bash
mysql -u <usuario> -p portal_transparencia < database/seeds/seed_municipios.sql
```

---

## Passo 4 — Aplicar o seed de indicadores

```bash
mysql -u <usuario> -p portal_transparencia < database/seeds/seed_indicadores.sql
```

---

## Executar todos os seeds de uma vez

```bash
# 1. Gerar o seed completo de municípios
python database/seeds/fetch_municipios.py

# 2. Aplicar schema e seeds em sequência
mysql -u <usuario> -p < database/schema.sql
mysql -u <usuario> -p portal_transparencia < database/seeds/seed_municipios.sql
mysql -u <usuario> -p portal_transparencia < database/seeds/seed_indicadores.sql
```

---

## Verificação

Após aplicar os seeds, execute os smoke tests para verificar que tudo está correto:

```bash
# Via SQL
mysql -u <usuario> -p portal_transparencia < database/tests/smoke_test.sql

# Via Python (recomendado — exibe PASS/FAIL por verificação)
DB_HOST=localhost DB_PORT=3306 DB_USER=<usuario> DB_PASSWORD=<senha> DB_NAME=portal_transparencia \
    python database/tests/smoke_test.py
```

Consulte `database/README.md` para instruções completas de configuração.

---

## Indicadores incluídos no seed

O `seed_indicadores.sql` inclui **23 indicadores** distribuídos nas quatro categorias:

### Educação (6 indicadores)
- Taxa de Alfabetização — IBGE/Censo Demográfico
- Taxa de Escolarização Líquida no Ensino Fundamental — IBGE/Censo Demográfico
- IDEB — Anos Iniciais do Ensino Fundamental — INEP
- IDEB — Anos Finais do Ensino Fundamental — INEP
- Taxa de Distorção Idade-Série no Ensino Fundamental — INEP
- Média de Anos de Estudo da População Adulta — IBGE/Censo Demográfico

### Saúde (6 indicadores)
- Taxa de Mortalidade Infantil — DATASUS/SIM
- Cobertura de Atenção Básica — DATASUS/CNES
- Leitos Hospitalares por 1.000 Habitantes — DATASUS/CNES
- Taxa de Mortalidade por Doenças Cardiovasculares — DATASUS/SIM
- Cobertura Vacinal — Tetravalente/Pentavalente — DATASUS/SI-PNI
- Taxa de Internações por Condições Sensíveis à Atenção Básica — DATASUS/SIH

### Segurança (5 indicadores)
- Taxa de Homicídios — SINESP
- Taxa de Roubos — SINESP
- Taxa de Furtos — SINESP
- Taxa de Estupros — SINESP
- Taxa de Crimes Violentos Letais Intencionais (CVLI) — SINESP

### Saneamento (6 indicadores)
- Cobertura de Abastecimento de Água — SNIS
- Cobertura de Esgotamento Sanitário — SNIS
- Cobertura de Coleta de Resíduos Sólidos — SNIS
- Índice de Tratamento de Esgoto — SNIS
- Perdas de Água na Distribuição — SNIS
- Cobertura de Destinação Adequada de Resíduos Sólidos — SNIS
