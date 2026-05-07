# Documento de Design Técnico

## Portal de Transparência Municipal

---

## Visão Geral

O Portal de Transparência Municipal é uma plataforma web que permite a qualquer cidadão pesquisar um município brasileiro pelo nome e visualizar painéis históricos de indicadores públicos nas dimensões de Educação, Saúde, Segurança e Saneamento.

A plataforma é composta por quatro camadas independentes:

1. **Frontend** — aplicação Next.js que serve a interface do usuário
2. **API REST** — serviço Node.js/Express que expõe os dados do banco
3. **Banco de Dados** — MySQL relacional hospedado localmente
4. **Pipeline ETL** — scripts Python (Pandas) orquestrados via n8n

O princípio arquitetural central é que o **Código IBGE de 7 dígitos** é a única chave relacional do sistema. O nome do município é usado apenas para busca textual e exibição; nunca como chave em joins ou parâmetros de API.

---

## Arquitetura

### Diagrama de Componentes

```mermaid
graph TB
    subgraph "Usuário"
        Browser["Navegador Web"]
    end

    subgraph "Frontend (Next.js)"
        Pages["Pages / App Router"]
        Components["Componentes React"]
        Cache_FE["Cache de Sessão (React Query)"]
        SW["Service Worker (PWA)"]
    end

    subgraph "API REST (Node.js/Express)"
        Router["Router /api/v1"]
        Controllers["Controllers"]
        Cache_API["Cache em Memória (node-cache, TTL 1h)"]
        Validators["Validadores de Input"]
    end

    subgraph "Banco de Dados (MySQL)"
        municipios["municipios"]
        indicadores["indicadores"]
        fatos["fatos_indicadores"]
        quarentena["etl_quarentena"]
        etl_log["etl_execucoes"]
    end

    subgraph "Pipeline ETL"
        n8n["Orquestrador n8n"]
        Extract["Extração (Python/Pandas)"]
        Transform["Transformação + Resolução IBGE"]
        Load["Carga (Upsert MySQL)"]
    end

    subgraph "Fontes Externas"
        IBGE["IBGE"]
        DATASUS["DATASUS"]
        SNIS["SNIS"]
        SINESP["SINESP"]
    end

    Browser --> Pages
    Pages --> Components
    Components --> Cache_FE
    Cache_FE --> Router
    Router --> Validators
    Validators --> Controllers
    Controllers --> Cache_API
    Cache_API --> municipios
    Cache_API --> indicadores
    Cache_API --> fatos

    n8n --> Extract
    Extract --> IBGE
    Extract --> DATASUS
    Extract --> SNIS
    Extract --> SINESP
    Extract --> Transform
    Transform --> Load
    Load --> fatos
    Load --> quarentena
    Load --> etl_log
```

### Decisão: Node.js/Express para a API

A API é implementada em **Node.js com Express** em vez de FastAPI (Python) pelos seguintes motivos:

- **Coesão de stack**: O frontend é Next.js (JavaScript/TypeScript). Manter a API em TypeScript reduz a carga cognitiva e permite compartilhar tipos entre frontend e backend.
- **Ecossistema de cache**: Bibliotecas como `node-cache` e `ioredis` são maduras e simples de integrar.
- **Driver MySQL nativo**: O pacote `mysql2` oferece suporte a prepared statements, pool de conexões e promises nativas.
- **Separação de responsabilidades**: O Python já é usado no ETL (Pandas), que é onde faz mais sentido pela maturidade do ecossistema de dados.

### Decisão: React Query para Cache no Frontend

O **TanStack Query (React Query)** é usado para gerenciamento de estado assíncrono e cache no frontend porque:

- Oferece cache por chave de query (o Código IBGE serve como chave natural)
- Controla stale time e garbage collection automaticamente
- Evita requisições duplicadas para o mesmo município na mesma sessão
- Integra-se nativamente com Next.js App Router

---

## Componentes e Interfaces

### Frontend (Next.js)

#### Estrutura de Pastas

```
src/
├── app/
│   ├── page.tsx                    # Página inicial com Autocomplete
│   ├── municipio/
│   │   └── [codigoIbge]/
│   │       └── page.tsx            # Dashboard do município
│   └── layout.tsx
├── components/
│   ├── autocomplete/
│   │   ├── AutocompleteInput.tsx   # Campo de busca com debounce
│   │   └── SuggestionList.tsx      # Lista de sugestões
│   ├── dashboard/
│   │   ├── DashboardHeader.tsx     # Nome, UF, Código IBGE
│   │   ├── CategorySection.tsx     # Seção por categoria
│   │   ├── IndicatorChart.tsx      # Gráfico de linha (Recharts)
│   │   └── SkeletonPanel.tsx       # Loading skeleton
│   └── ui/
│       ├── ErrorMessage.tsx
│       └── LoadingSpinner.tsx
├── hooks/
│   ├── useAutocompleteMunicipios.ts
│   └── useDashboardData.ts
├── lib/
│   ├── api-client.ts               # Funções de fetch para a API
│   └── query-client.ts             # Configuração do React Query
└── types/
    └── api.ts                      # Tipos TypeScript dos contratos da API
```

#### Componente: AutocompleteInput

- Aceita entrada no formato "Nome da Cidade - UF"
- Aplica debounce de 300ms antes de disparar a busca
- Dispara busca apenas com 3 ou mais caracteres
- Ao selecionar, armazena o `codigoIbge` no estado e navega para `/municipio/[codigoIbge]`
- Ao limpar, reseta o estado de seleção

#### Componente: IndicatorChart

- Usa **Recharts** (`LineChart`) para renderizar a série histórica
- Eixo X: ano (numérico)
- Eixo Y: valor do indicador com unidade de medida
- Tooltip interativo com valor e ano
- Responsivo via `ResponsiveContainer`

### API REST (Node.js/Express)

#### Estrutura de Pastas

```
api/
├── src/
│   ├── routes/
│   │   ├── municipios.ts           # GET /api/v1/municipios/busca
│   │   ├── indicadores.ts          # GET /api/v1/municipios/:codigoIbge/indicadores
│   │   └── health.ts               # GET /api/v1/health
│   ├── controllers/
│   │   ├── municipiosController.ts
│   │   └── indicadoresController.ts
│   ├── services/
│   │   ├── municipiosService.ts
│   │   └── indicadoresService.ts
│   ├── middleware/
│   │   ├── validateCodigoIbge.ts   # Validação de 7 dígitos numéricos
│   │   └── errorHandler.ts
│   ├── cache/
│   │   └── cacheService.ts         # node-cache com TTL configurável
│   ├── db/
│   │   └── connection.ts           # Pool de conexões mysql2
│   └── app.ts
├── package.json
└── tsconfig.json
```

### Pipeline ETL (Python + n8n)

#### Estrutura de Pastas

```
etl/
├── extractors/
│   ├── ibge_extractor.py
│   ├── datasus_extractor.py
│   ├── snis_extractor.py
│   └── sinesp_extractor.py
├── transformers/
│   ├── ibge_resolver.py            # Resolução nome → Código IBGE
│   ├── cleaner.py                  # Limpeza e normalização
│   └── validator.py                # Validação de Código IBGE
├── loaders/
│   └── mysql_loader.py             # Upsert com mysql-connector-python
├── utils/
│   ├── logger.py                   # Logging estruturado
│   └── retry.py                    # Retry com backoff exponencial
├── quarantine/
│   └── quarantine_handler.py       # Registro de registros inválidos
└── main.py                         # Entry point chamado pelo n8n
```

---

## Modelos de Dados

### Schema MySQL

```sql
-- Tabela de municípios (dimensão principal)
CREATE TABLE municipios (
    codigo_ibge   CHAR(7)      NOT NULL,
    nome          VARCHAR(100) NOT NULL,
    uf            CHAR(2)      NOT NULL,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (codigo_ibge)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de metadados de indicadores (dimensão)
CREATE TABLE indicadores (
    id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    nome          VARCHAR(200)  NOT NULL,
    categoria     ENUM('educacao', 'saude', 'seguranca', 'saneamento') NOT NULL,
    unidade       VARCHAR(50)   NOT NULL,
    fonte         VARCHAR(100)  NOT NULL,
    descricao     TEXT,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_categoria (categoria)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de fatos (série histórica)
CREATE TABLE fatos_indicadores (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    codigo_ibge   CHAR(7)         NOT NULL,
    indicador_id  INT UNSIGNED    NOT NULL,
    ano           SMALLINT        NOT NULL,
    valor         DECIMAL(15, 4)  NOT NULL,
    created_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fato (codigo_ibge, indicador_id, ano),
    INDEX idx_ibge_ano (codigo_ibge, ano),
    FOREIGN KEY (codigo_ibge)  REFERENCES municipios(codigo_ibge),
    FOREIGN KEY (indicador_id) REFERENCES indicadores(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de quarentena do ETL
CREATE TABLE etl_quarentena (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    execucao_id   BIGINT UNSIGNED NOT NULL,
    fonte         VARCHAR(100)    NOT NULL,
    dado_raw      JSON            NOT NULL,
    motivo        VARCHAR(500)    NOT NULL,
    created_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_execucao (execucao_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de log de execuções do ETL
CREATE TABLE etl_execucoes (
    id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    fonte               VARCHAR(100)    NOT NULL,
    iniciado_em         TIMESTAMP       NOT NULL,
    concluido_em        TIMESTAMP,
    status              ENUM('em_andamento', 'sucesso', 'falha') NOT NULL DEFAULT 'em_andamento',
    registros_extraidos INT UNSIGNED    DEFAULT 0,
    registros_transformados INT UNSIGNED DEFAULT 0,
    registros_carregados INT UNSIGNED   DEFAULT 0,
    registros_quarentena INT UNSIGNED   DEFAULT 0,
    erro_mensagem       TEXT,
    PRIMARY KEY (id),
    INDEX idx_fonte_status (fonte, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Contratos JSON da API

#### `GET /api/v1/municipios/busca?q={query}`

**Requisição:**
- `q` (string, obrigatório): string de busca com mínimo 3 caracteres

**Resposta 200:**
```json
{
  "data": [
    {
      "codigoIbge": "3550308",
      "nome": "São Paulo",
      "uf": "SP"
    }
  ],
  "total": 1
}
```

**Resposta 400 (query inválida):**
```json
{
  "error": "INVALID_QUERY",
  "message": "O parâmetro 'q' deve ter no mínimo 3 caracteres.",
  "statusCode": 400
}
```

---

#### `GET /api/v1/municipios/:codigoIbge/indicadores`

**Parâmetro de rota:**
- `codigoIbge` (string): exatamente 7 dígitos numéricos

**Resposta 200:**
```json
{
  "municipio": {
    "codigoIbge": "3550308",
    "nome": "São Paulo",
    "uf": "SP"
  },
  "categorias": {
    "educacao": [
      {
        "indicadorId": 1,
        "nome": "Taxa de Alfabetização",
        "unidade": "%",
        "fonte": "IBGE/Censo",
        "serieHistorica": [
          { "ano": 2010, "valor": 95.2 },
          { "ano": 2015, "valor": 96.1 },
          { "ano": 2020, "valor": 97.3 }
        ]
      }
    ],
    "saude": [],
    "seguranca": [],
    "saneamento": []
  }
}
```

**Resposta 400 (código IBGE inválido):**
```json
{
  "error": "INVALID_CODIGO_IBGE",
  "message": "O Código IBGE deve conter exatamente 7 dígitos numéricos.",
  "statusCode": 400
}
```

**Resposta 404 (município não encontrado):**
```json
{
  "error": "MUNICIPIO_NOT_FOUND",
  "message": "Nenhum município encontrado com o Código IBGE '9999999'.",
  "statusCode": 404
}
```

---

#### `GET /api/v1/health`

**Resposta 200:**
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Resposta 503 (banco indisponível):**
```json
{
  "status": "degraded",
  "database": "disconnected",
  "message": "Banco de dados indisponível.",
  "statusCode": 503
}
```

---

## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. As propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Resultados de busca respeitam o limite máximo

*Para qualquer* string de busca com 3 ou mais caracteres, o endpoint `GET /api/v1/municipios/busca` deve retornar no máximo 10 municípios na lista de resultados.

**Valida: Requisito 1.2**

---

### Propriedade 2: Resultados de busca contêm os campos obrigatórios

*Para qualquer* resultado retornado pelo endpoint de busca, cada item deve conter os campos `codigoIbge` (string de exatamente 7 dígitos numéricos), `nome` (string não vazia) e `uf` (string de exatamente 2 caracteres).

**Valida: Requisito 1.4**

---

### Propriedade 3: Código IBGE inválido retorna HTTP 400

*Para qualquer* string que não seja exatamente 7 dígitos numéricos (incluindo strings vazias, com letras, com menos ou mais dígitos, com espaços), o endpoint de indicadores deve retornar HTTP 400 com o campo `error` igual a `"INVALID_CODIGO_IBGE"`.

**Valida: Requisito 5.3**

---

### Propriedade 4: Município inexistente retorna HTTP 404

*Para qualquer* string de 7 dígitos numéricos que não corresponda a nenhum município cadastrado no banco de dados, o endpoint de indicadores deve retornar HTTP 404 com o campo `error` igual a `"MUNICIPIO_NOT_FOUND"`.

**Valida: Requisito 2.7**

---

### Propriedade 5: Respostas da API sempre têm Content-Type JSON com UTF-8

*Para qualquer* requisição válida a qualquer endpoint da API, o header `Content-Type` da resposta deve ser `application/json` com charset `utf-8`.

**Valida: Requisito 5.2**

---

### Propriedade 6: Unicidade da combinação (codigo_ibge, indicador_id, ano)

*Para qualquer* combinação de `(codigo_ibge, indicador_id, ano)` já existente na tabela `fatos_indicadores`, uma tentativa de inserção de um segundo registro com a mesma combinação deve ser rejeitada pelo banco de dados com erro de constraint de unicidade.

**Valida: Requisito 3.2**

---

### Propriedade 7: Integridade referencial — rejeição de código IBGE inválido

*Para qualquer* código IBGE que não exista na tabela `municipios`, uma tentativa de inserção na tabela `fatos_indicadores` com esse código deve ser rejeitada pelo banco de dados com erro de foreign key constraint.

**Valida: Requisito 3.4**

---

### Propriedade 8: Upsert do ETL é idempotente

*Para qualquer* conjunto de registros válidos, executar a operação de upsert duas vezes consecutivas deve produzir exatamente o mesmo estado final no banco de dados que executar uma única vez — sem duplicatas e com os valores mais recentes.

**Valida: Requisito 4.4**

---

### Propriedade 9: Registros inválidos vão para quarentena sem interromper o lote

*Para qualquer* lote de registros contendo uma mistura de registros válidos e registros com código IBGE inválido ou ausente, o pipeline ETL deve: (a) inserir todos os registros válidos no banco de dados, (b) registrar todos os registros inválidos na tabela de quarentena, e (c) não lançar exceção que interrompa o processamento do lote.

**Valida: Requisito 4.5**

---

### Propriedade 10: Log de execução reflete as contagens reais do lote

*Para qualquer* lote de registros processado pelo pipeline ETL, o registro de log da execução deve conter contagens que somam corretamente: `registros_extraidos = registros_carregados + registros_quarentena` (desconsiderando registros descartados por outros motivos).

**Valida: Requisito 4.6**

---

### Propriedade 11: Retry com backoff exponencial em falha de conectividade

*Para qualquer* falha de conectividade simulada com a fonte governamental, o pipeline ETL deve realizar exatamente 3 tentativas, com o intervalo entre cada tentativa sendo estritamente maior que o intervalo anterior (backoff exponencial), antes de registrar a falha definitiva.

**Valida: Requisito 4.7**

---

### Propriedade 12: API retorna HTTP 503 quando o banco está indisponível

*Para qualquer* requisição a qualquer endpoint de dados da API quando o banco de dados estiver indisponível, a API deve retornar HTTP 503 com o campo `status` igual a `"degraded"` — nunca HTTP 500 ou erro não tratado.

**Valida: Requisito 5.7**

---

### Propriedade 13: Frontend usa apenas a API interna

*Para qualquer* interação do usuário com o frontend (busca, navegação, carregamento de dashboard), todas as requisições de rede devem ter como destino exclusivamente a API interna (`/api/v1/`), sem nenhuma requisição direta a domínios externos.

**Valida: Requisito 6.2**

---

### Propriedade 14: Cache de sessão evita requisições duplicadas

*Para qualquer* município já visitado na sessão atual, uma segunda navegação para o dashboard desse município não deve gerar nova requisição à API — os dados devem ser servidos pelo cache do React Query.

**Valida: Requisito 6.4**

---

## Tratamento de Erros

### Estratégia de Erros na API

Todos os erros seguem o contrato JSON padronizado:

```json
{
  "error": "CODIGO_DO_ERRO",
  "message": "Mensagem legível para o desenvolvedor.",
  "statusCode": 400
}
```

| Situação | HTTP Status | Código de Erro |
|---|---|---|
| Código IBGE com formato inválido | 400 | `INVALID_CODIGO_IBGE` |
| Parâmetro de busca muito curto | 400 | `INVALID_QUERY` |
| Município não encontrado | 404 | `MUNICIPIO_NOT_FOUND` |
| Banco de dados indisponível | 503 | `DATABASE_UNAVAILABLE` |
| Erro interno não esperado | 500 | `INTERNAL_ERROR` |

O middleware `errorHandler` captura todas as exceções não tratadas e garante que nenhum stack trace seja exposto ao cliente.

### Estratégia de Erros no Frontend

- Erros de rede e HTTP 4xx/5xx são capturados pelo React Query
- O componente `ErrorMessage` exibe mensagem amigável sem detalhes técnicos
- Botão "Tentar novamente" dispara `refetch()` do React Query
- Erros de validação de input são tratados localmente no componente, sem requisição à API

### Estratégia de Erros no ETL

- Registros com código IBGE inválido → tabela `etl_quarentena`
- Falhas de conectividade → retry com backoff exponencial (3 tentativas: 1s, 2s, 4s)
- Falha após 3 tentativas → log de erro + notificação ao operador via n8n
- Erros de constraint do banco → log de erro + registro em quarentena

---

## Estratégia de Testes

### Testes Unitários

Focados em lógica pura sem dependências externas:

- Validação do formato do Código IBGE (7 dígitos numéricos)
- Lógica de debounce do Autocomplete
- Formatação de dados para os gráficos Recharts
- Funções de transformação do ETL (limpeza, normalização, resolução IBGE)
- Lógica de retry com backoff exponencial

### Testes Baseados em Propriedades

Utilizar **fast-check** (TypeScript/Node.js) para a API e **Hypothesis** (Python) para o ETL. Cada teste deve executar no mínimo **100 iterações**.

Cada teste de propriedade deve ser anotado com o seguinte formato de tag:

```
Feature: portal-transparencia-municipal, Property {número}: {texto da propriedade}
```

As propriedades a serem implementadas como testes baseados em propriedades são:

- **Propriedade 1** — Limite de 10 resultados na busca (fast-check, API)
- **Propriedade 2** — Campos obrigatórios nos resultados de busca (fast-check, API)
- **Propriedade 3** — HTTP 400 para Código IBGE inválido (fast-check, API)
- **Propriedade 4** — HTTP 404 para município inexistente (fast-check, API)
- **Propriedade 5** — Content-Type JSON UTF-8 em todas as respostas (fast-check, API)
- **Propriedade 6** — Unicidade (codigo_ibge, indicador_id, ano) no banco (Hypothesis, ETL)
- **Propriedade 7** — Rejeição de FK inválida no banco (Hypothesis, ETL)
- **Propriedade 8** — Idempotência do upsert (Hypothesis, ETL)
- **Propriedade 9** — Quarentena sem interrupção do lote (Hypothesis, ETL)
- **Propriedade 10** — Contagens corretas no log de execução (Hypothesis, ETL)
- **Propriedade 11** — Retry com backoff exponencial (Hypothesis, ETL)
- **Propriedade 12** — HTTP 503 com banco indisponível (fast-check, API)

### Testes de Integração

Verificam o comportamento do sistema com dependências reais ou simuladas:

- Endpoint de busca com banco de dados real (banco de teste)
- Endpoint de indicadores com banco de dados real
- Health check com banco disponível e indisponível
- Pipeline ETL completo com banco de teste
- Performance: série histórica em menos de 200ms (banco) e 500ms (API)
- Performance: FCP da página inicial em menos de 1,5s (Lighthouse CI)

### Testes de Exemplo (Snapshot / UI)

- Renderização do componente `IndicatorChart` com dados mockados
- Layout responsivo do Dashboard em viewport de 375px
- Exibição das quatro seções de categorias no Dashboard
- Mensagem "Nenhum município encontrado" no Autocomplete
- Estado de loading (skeleton) durante carregamento
- Mensagem de erro amigável quando a API retorna erro

### Testes de Fumaça (Smoke Tests)

Verificações únicas de configuração e infraestrutura:

- Schema do banco de dados: chaves primárias, foreign keys e índices corretos
- Todos os endpoints respondem sob o prefixo `/api/v1/`
- Endpoint `/api/v1/health` retorna HTTP 200
- Service Worker registrado e cacheando assets estáticos
