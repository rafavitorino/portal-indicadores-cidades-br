# Plano de Implementação

## Portal de Transparência Municipal

---

## Tarefas

- [x] 1. Configuração do Banco de Dados MySQL
  - [x] 1.1 Criar o schema do banco de dados com as tabelas `municipios`, `indicadores`, `fatos_indicadores`, `etl_quarentena` e `etl_execucoes`
  - [x] 1.2 Definir chaves primárias, foreign keys e constraints de unicidade conforme o design (Código IBGE como PK em `municipios` e FK em `fatos_indicadores`)
  - [x] 1.3 Criar índices compostos em `fatos_indicadores` nas colunas `(codigo_ibge, ano)` e `(codigo_ibge, indicador_id, ano)`
  - [x] 1.4 Popular a tabela `municipios` com todos os municípios brasileiros (5.570 municípios) a partir da base do IBGE
  - [x] 1.5 Popular a tabela `indicadores` com os metadados iniciais dos indicadores de Educação, Saúde, Segurança e Saneamento
  - [x] 1.6 Escrever testes de fumaça verificando o schema: PKs, FKs, índices e constraints de unicidade

- [x] 2. Configuração do Projeto da API REST (Node.js/Express)
  - [x] 2.1 Inicializar o projeto Node.js com TypeScript, Express e dependências (`mysql2`, `node-cache`, `zod`, `express-async-errors`)
  - [x] 2.2 Configurar o pool de conexões MySQL com `mysql2` e variáveis de ambiente para credenciais
  - [x] 2.3 Implementar o middleware de tratamento de erros global (`errorHandler`) que garante o contrato JSON padronizado de erros
  - [x] 2.4 Implementar o middleware de validação do Código IBGE (`validateCodigoIbge`) que rejeita strings que não sejam exatamente 7 dígitos numéricos com HTTP 400
  - [x] 2.5 Configurar o serviço de cache em memória (`node-cache`) com TTL de 1 hora para o endpoint de série histórica

- [x] 3. Implementação dos Endpoints da API REST
  - [x] 3.1 Implementar `GET /api/v1/municipios/busca?q={query}` que retorna até 10 municípios com `codigoIbge`, `nome` e `uf`, rejeitando queries com menos de 3 caracteres com HTTP 400
  - [x] 3.2 Implementar `GET /api/v1/municipios/:codigoIbge/indicadores` que retorna a série histórica agrupada por categoria, com HTTP 404 para município inexistente e HTTP 400 para código IBGE inválido
  - [x] 3.3 Implementar `GET /api/v1/health` que retorna HTTP 200 com status do banco de dados, e HTTP 503 quando o banco estiver indisponível
  - [x] 3.4 Garantir que todos os endpoints retornem `Content-Type: application/json; charset=utf-8`
  - [x] 3.5 Garantir que a API retorne HTTP 503 em todos os endpoints de dados quando o banco de dados estiver indisponível

- [ ] 4. Testes Baseados em Propriedades da API (fast-check)
  - [ ] 4.1 Escrever teste de propriedade para a Propriedade 1: para qualquer string de busca com 3+ caracteres, o resultado deve ter no máximo 10 itens
    - Tag: `Feature: portal-transparencia-municipal, Property 1: Resultados de busca respeitam o limite máximo`
  - [ ] 4.2 Escrever teste de propriedade para a Propriedade 2: para qualquer resultado de busca, cada item deve conter `codigoIbge` (7 dígitos), `nome` e `uf` (2 chars)
    - Tag: `Feature: portal-transparencia-municipal, Property 2: Resultados de busca contêm os campos obrigatórios`
  - [ ] 4.3 Escrever teste de propriedade para a Propriedade 3: para qualquer string que não seja 7 dígitos numéricos, o endpoint de indicadores deve retornar HTTP 400
    - Tag: `Feature: portal-transparencia-municipal, Property 3: Código IBGE inválido retorna HTTP 400`
  - [ ] 4.4 Escrever teste de propriedade para a Propriedade 4: para qualquer string de 7 dígitos que não exista no banco, o endpoint deve retornar HTTP 404
    - Tag: `Feature: portal-transparencia-municipal, Property 4: Município inexistente retorna HTTP 404`
  - [ ] 4.5 Escrever teste de propriedade para a Propriedade 5: para qualquer requisição válida, o Content-Type deve ser `application/json` com charset `utf-8`
    - Tag: `Feature: portal-transparencia-municipal, Property 5: Respostas da API sempre têm Content-Type JSON com UTF-8`
  - [ ] 4.6 Escrever teste de propriedade para a Propriedade 12: quando o banco estiver indisponível, qualquer requisição a endpoints de dados deve retornar HTTP 503
    - Tag: `Feature: portal-transparencia-municipal, Property 12: API retorna HTTP 503 quando o banco está indisponível`

- [x] 5. Configuração do Projeto Frontend (Next.js)
  - [x] 5.1 Inicializar o projeto Next.js com TypeScript, App Router e dependências (`recharts`, `@tanstack/react-query`, `axios` ou `fetch`)
  - [x] 5.2 Configurar o cliente React Query com `staleTime` de 1 hora e `gcTime` de 24 horas para cache de sessão
  - [x] 5.3 Definir os tipos TypeScript dos contratos da API em `src/types/api.ts` (interfaces para `MunicipioSugestao`, `DashboardResponse`, `SerieHistorica`, etc.)
  - [x] 5.4 Implementar o cliente de API em `src/lib/api-client.ts` com funções tipadas para cada endpoint, garantindo que todas as requisições vão para `/api/v1/`

- [ ] 6. Implementação do Componente de Autocomplete
  - [ ] 6.1 Implementar o hook `useAutocompleteMunicipios` com debounce de 300ms e ativação apenas com 3+ caracteres, usando React Query para cache
  - [ ] 6.2 Implementar o componente `AutocompleteInput` com campo de busca no formato "Nome da Cidade - UF", exibindo lista de até 10 sugestões
  - [ ] 6.3 Implementar a lógica de seleção: ao selecionar um município, armazenar o `codigoIbge` e navegar para `/municipio/[codigoIbge]`
  - [ ] 6.4 Implementar a lógica de limpeza: ao limpar o campo, resetar o estado de seleção e ocultar a lista de sugestões
  - [ ] 6.5 Exibir a mensagem "Nenhum município encontrado" quando a API retornar lista vazia

- [ ] 7. Implementação do Dashboard de Indicadores
  - [ ] 7.1 Implementar a página `/municipio/[codigoIbge]/page.tsx` que extrai o código IBGE da URL e carrega os dados via React Query
  - [ ] 7.2 Implementar o hook `useDashboardData` que busca a série histórica pelo código IBGE e gerencia os estados de loading, erro e sucesso
  - [ ] 7.3 Implementar o componente `DashboardHeader` exibindo nome do município, sigla do estado e código IBGE
  - [ ] 7.4 Implementar o componente `CategorySection` que organiza os indicadores nas quatro seções: Educação, Saúde, Segurança e Saneamento
  - [ ] 7.5 Implementar o componente `IndicatorChart` usando `Recharts LineChart` com eixo X (ano), eixo Y (valor com unidade) e tooltip interativo
  - [ ] 7.6 Implementar o componente `SkeletonPanel` exibido durante o carregamento dos dados da API
  - [ ] 7.7 Implementar o componente `ErrorMessage` com mensagem amigável e botão "Tentar novamente" que dispara `refetch()`, sem expor detalhes técnicos

- [ ] 8. Responsividade e Performance do Frontend
  - [ ] 8.1 Implementar layout responsivo no Dashboard com CSS Grid/Flexbox que reorganiza os painéis em coluna única para viewports abaixo de 768px
  - [ ] 8.2 Configurar o Service Worker para cache de assets estáticos (Next.js PWA com `next-pwa` ou configuração manual)
  - [ ] 8.3 Verificar que o cache do React Query evita requisições duplicadas para municípios já visitados na sessão
  - [ ] 8.4 Medir e validar o First Contentful Paint (FCP) da página inicial abaixo de 1,5s usando Lighthouse CI

- [ ] 9. Testes Baseados em Propriedades do Frontend (fast-check)
  - [ ] 9.1 Escrever teste de propriedade para a Propriedade 13: para qualquer interação do usuário, todas as requisições de rede devem ter como destino apenas `/api/v1/`
    - Tag: `Feature: portal-transparencia-municipal, Property 13: Frontend usa apenas a API interna`
  - [ ] 9.2 Escrever teste de propriedade para a Propriedade 14: para qualquer município já visitado na sessão, uma segunda visita não deve gerar nova requisição à API
    - Tag: `Feature: portal-transparencia-municipal, Property 14: Cache de sessão evita requisições duplicadas`

- [ ] 10. Implementação do Pipeline ETL (Python)
  - [ ] 10.1 Implementar o utilitário de retry com backoff exponencial em `etl/utils/retry.py` (3 tentativas com intervalos 1s, 2s, 4s)
  - [ ] 10.2 Implementar o logger estruturado em `etl/utils/logger.py` que registra contagens de extraídos, transformados, carregados e em quarentena
  - [ ] 10.3 Implementar o resolvedor de Código IBGE em `etl/transformers/ibge_resolver.py` que converte nome de município para código IBGE de 7 dígitos
  - [ ] 10.4 Implementar o validador de Código IBGE em `etl/transformers/validator.py` que verifica o formato de 7 dígitos numéricos
  - [ ] 10.5 Implementar o handler de quarentena em `etl/quarantine/quarantine_handler.py` que registra registros inválidos na tabela `etl_quarentena` sem interromper o lote
  - [ ] 10.6 Implementar o loader MySQL em `etl/loaders/mysql_loader.py` com operações de upsert (`INSERT ... ON DUPLICATE KEY UPDATE`) para a tabela `fatos_indicadores`
  - [ ] 10.7 Implementar os extractors para cada fonte governamental (IBGE, DATASUS, SNIS, SINESP) com tratamento de erros de conectividade usando o utilitário de retry
  - [ ] 10.8 Implementar o `main.py` como entry point do ETL que orquestra extração → transformação → carga e registra a execução na tabela `etl_execucoes`

- [ ] 11. Testes Baseados em Propriedades do ETL (Hypothesis)
  - [ ] 11.1 Escrever teste de propriedade para a Propriedade 6: para qualquer combinação (codigo_ibge, indicador_id, ano) já existente, inserção duplicada deve ser rejeitada
    - Tag: `Feature: portal-transparencia-municipal, Property 6: Unicidade da combinação (codigo_ibge, indicador_id, ano)`
  - [ ] 11.2 Escrever teste de propriedade para a Propriedade 7: para qualquer código IBGE inexistente na tabela `municipios`, inserção em `fatos_indicadores` deve ser rejeitada
    - Tag: `Feature: portal-transparencia-municipal, Property 7: Integridade referencial — rejeição de código IBGE inválido`
  - [ ] 11.3 Escrever teste de propriedade para a Propriedade 8: para qualquer conjunto de registros válidos, executar o upsert duas vezes deve produzir o mesmo estado final
    - Tag: `Feature: portal-transparencia-municipal, Property 8: Upsert do ETL é idempotente`
  - [ ] 11.4 Escrever teste de propriedade para a Propriedade 9: para qualquer lote com registros válidos e inválidos misturados, os válidos devem ser carregados e os inválidos devem ir para quarentena sem exceção
    - Tag: `Feature: portal-transparencia-municipal, Property 9: Registros inválidos vão para quarentena sem interromper o lote`
  - [ ] 11.5 Escrever teste de propriedade para a Propriedade 10: para qualquer lote processado, as contagens no log devem refletir corretamente os registros carregados e em quarentena
    - Tag: `Feature: portal-transparencia-municipal, Property 10: Log de execução reflete as contagens reais do lote`
  - [ ] 11.6 Escrever teste de propriedade para a Propriedade 11: para qualquer falha de conectividade simulada, o sistema deve realizar exatamente 3 tentativas com intervalos exponencialmente crescentes
    - Tag: `Feature: portal-transparencia-municipal, Property 11: Retry com backoff exponencial em falha de conectividade`

- [ ] 12. Configuração do Orquestrador n8n
  - [ ] 12.1 Criar o workflow n8n para cada fonte governamental com agenda configurável (cron)
  - [ ] 12.2 Configurar o nó de execução do script Python (`main.py`) com os parâmetros de fonte
  - [ ] 12.3 Configurar notificação ao operador em caso de falha definitiva após 3 tentativas de retry
  - [ ] 12.4 Testar a execução manual do workflow n8n para cada fonte e verificar os registros na tabela `etl_execucoes`

- [ ] 13. Testes de Integração End-to-End
  - [ ] 13.1 Escrever testes de integração para o endpoint de busca com banco de dados de teste populado
  - [ ] 13.2 Escrever testes de integração para o endpoint de indicadores com banco de dados de teste
  - [ ] 13.3 Escrever teste de integração verificando que a série histórica é retornada em menos de 500ms para municípios com até 30 anos e 50 indicadores
  - [ ] 13.4 Escrever teste de integração verificando que consultas ao banco completam em menos de 200ms para municípios com até 30 anos e 50 indicadores
  - [ ] 13.5 Escrever teste de integração do pipeline ETL completo com banco de dados de teste (extração mockada → transformação → carga → verificação)
