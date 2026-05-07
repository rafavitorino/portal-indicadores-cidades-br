# Documento de Requisitos

## Introdução

O **Portal de Transparência Municipal** é uma plataforma web que permite a qualquer cidadão pesquisar um município brasileiro e visualizar painéis históricos de indicadores públicos nas dimensões de Educação, Saúde, Segurança e Saneamento. A plataforma é alimentada exclusivamente por um banco de dados relacional interno, mantido atualizado por pipelines de ETL automatizados, garantindo resiliência e independência das fontes governamentais externas.

A chave relacional central de todo o sistema é o **Código IBGE de 7 dígitos** do município, nunca o nome da cidade. O frontend realiza a resolução do nome digitado para o código IBGE antes de qualquer consulta à API.

---

## Glossário

- **Portal**: A aplicação web completa (frontend + API) do Portal de Transparência Municipal.
- **Frontend**: A aplicação cliente construída em Next.js responsável pela interface do usuário.
- **API**: O serviço backend leve (REST) que expõe os dados do banco de dados ao Frontend.
- **Banco_de_Dados**: O banco MySQL relacional hospedado localmente que armazena todos os dados municipais.
- **Pipeline_ETL**: O conjunto de scripts Python (Pandas) orquestrados via n8n responsáveis por extrair, transformar e carregar dados nas fontes governamentais para o Banco_de_Dados.
- **Código_IBGE**: Identificador numérico de 7 dígitos atribuído pelo IBGE a cada município brasileiro. É a chave primária relacional de todo o sistema.
- **Município**: Entidade geográfica administrativa brasileira identificada unicamente pelo Código_IBGE.
- **Indicador**: Métrica pública mensurável associada a um Município e a um ano específico, pertencente a uma das categorias: Educação, Saúde, Segurança ou Saneamento.
- **Série_Histórica**: Conjunto ordenado de valores de um Indicador para um Município ao longo de múltiplos anos.
- **Autocomplete**: Componente de busca do Frontend que sugere municípios em tempo real conforme o usuário digita, resolvendo a entrada textual para o Código_IBGE correspondente.
- **Dashboard**: Tela do Frontend que exibe os painéis visuais com a Série_Histórica dos Indicadores de um Município.
- **Fonte_Governamental**: Sistema externo de dados públicos (ex.: IBGE, DATASUS, SNIS, SINESP) do qual o Pipeline_ETL extrai dados. O Frontend nunca acessa a Fonte_Governamental diretamente.

---

## Requisitos

### Requisito 1: Busca de Município por Nome com Resolução para Código IBGE

**User Story:** Como cidadão, quero digitar o nome de uma cidade e o estado no campo de busca e ver sugestões em tempo real, para que eu possa selecionar o município correto e acessar seus dados sem precisar conhecer o Código IBGE.

#### Critérios de Aceite

1. THE Frontend SHALL exibir um campo de busca textual na página inicial que aceite entrada no formato "Nome da Cidade - UF".
2. WHEN o usuário digitar 3 ou mais caracteres no campo de busca, THE Autocomplete SHALL consultar o endpoint de busca da API e exibir uma lista de até 10 sugestões de municípios correspondentes em no máximo 300ms após a última tecla pressionada.
3. WHEN o usuário selecionar um município na lista de sugestões, THE Frontend SHALL armazenar o Código_IBGE do município selecionado e utilizá-lo exclusivamente em todas as requisições subsequentes à API.
4. THE API SHALL expor um endpoint de busca que receba uma string de consulta e retorne uma lista de municípios contendo, para cada resultado, o Código_IBGE, o nome do município e a sigla do estado.
5. THE Banco_de_Dados SHALL armazenar a tabela de municípios com o Código_IBGE como chave primária, o nome do município e a sigla do estado, sem utilizar o nome como chave relacional em nenhuma tabela.
6. IF a string de busca não corresponder a nenhum município cadastrado, THEN THE Autocomplete SHALL exibir a mensagem "Nenhum município encontrado" e não realizar navegação.
7. WHEN o usuário limpar o campo de busca, THE Frontend SHALL redefinir o estado de seleção e ocultar a lista de sugestões.

---

### Requisito 2: Exibição do Dashboard de Indicadores Municipais

**User Story:** Como cidadão, quero visualizar painéis com a evolução histórica dos indicadores públicos de um município, para que eu possa acompanhar o desempenho da cidade ao longo dos anos nas dimensões de Educação, Saúde, Segurança e Saneamento.

#### Critérios de Aceite

1. WHEN o usuário selecionar um município, THE Frontend SHALL navegar para a página de Dashboard do município e exibir o nome do município, a sigla do estado e o Código_IBGE como identificador de referência.
2. THE Dashboard SHALL organizar os Indicadores em quatro seções distintas: Educação, Saúde, Segurança e Saneamento.
3. WHEN a página de Dashboard for carregada, THE Frontend SHALL requisitar à API a Série_Histórica de todos os Indicadores do município utilizando exclusivamente o Código_IBGE como parâmetro de consulta.
4. THE API SHALL expor um endpoint que receba um Código_IBGE válido e retorne a Série_Histórica de todos os Indicadores do município agrupados por categoria, em formato JSON.
5. WHEN os dados forem recebidos da API, THE Frontend SHALL renderizar um gráfico de linha interativo para cada Indicador, exibindo o valor do Indicador no eixo Y e o ano no eixo X.
6. WHILE os dados estiverem sendo carregados da API, THE Frontend SHALL exibir um indicador visual de carregamento (skeleton ou spinner) em cada painel de Indicador.
7. IF o Código_IBGE recebido pela API não corresponder a nenhum município cadastrado, THEN THE API SHALL retornar o código HTTP 404 com uma mensagem de erro descritiva em JSON.
8. IF a API retornar erro, THEN THE Frontend SHALL exibir uma mensagem de erro amigável ao usuário e oferecer a opção de tentar novamente, sem expor detalhes técnicos internos.
9. WHERE o dispositivo do usuário tiver largura de tela inferior a 768px, THE Frontend SHALL reorganizar os painéis em layout de coluna única para garantir legibilidade em dispositivos móveis.

---

### Requisito 3: Modelagem Relacional e Integridade do Banco de Dados

**User Story:** Como arquiteto de software, quero que o banco de dados seja estritamente relacional e centrado no Código IBGE, para que a integridade referencial seja garantida e consultas históricas sejam eficientes.

#### Critérios de Aceite

1. THE Banco_de_Dados SHALL utilizar o Código_IBGE de 7 dígitos como chave primária da tabela de municípios e como chave estrangeira em todas as tabelas que referenciam um município.
2. THE Banco_de_Dados SHALL armazenar os valores de Indicadores em uma tabela de fatos que relaciona Código_IBGE, identificador do Indicador, ano de referência e valor numérico, com restrição de unicidade sobre a combinação (Código_IBGE, indicador_id, ano).
3. THE Banco_de_Dados SHALL armazenar os metadados de cada Indicador (nome, categoria, unidade de medida, fonte de origem) em uma tabela de dimensão separada, referenciada pela tabela de fatos.
4. IF uma operação de inserção ou atualização violar uma restrição de integridade referencial, THEN THE Banco_de_Dados SHALL rejeitar a operação e retornar um erro de constraint ao Pipeline_ETL.
5. THE Banco_de_Dados SHALL possuir índices nas colunas Código_IBGE e ano da tabela de fatos para garantir que consultas de Série_Histórica sejam executadas em no máximo 200ms para municípios com até 30 anos de histórico e 50 Indicadores.

---

### Requisito 4: Pipeline ETL de Ingestão de Dados

**User Story:** Como engenheiro de dados, quero que o pipeline ETL busque, transforme e carregue os dados das fontes governamentais de forma automatizada e rastreável, para que o banco de dados esteja sempre atualizado sem intervenção manual.

#### Critérios de Aceite

1. THE Pipeline_ETL SHALL executar a extração de dados de cada Fonte_Governamental de acordo com uma agenda configurável definida no orquestrador n8n.
2. WHEN o Pipeline_ETL concluir a extração de dados de uma Fonte_Governamental, THE Pipeline_ETL SHALL aplicar as transformações de limpeza e normalização antes de qualquer inserção no Banco_de_Dados.
3. THE Pipeline_ETL SHALL resolver o nome do município para o Código_IBGE correspondente durante a fase de transformação, antes da carga no Banco_de_Dados.
4. WHEN o Pipeline_ETL inserir ou atualizar registros no Banco_de_Dados, THE Pipeline_ETL SHALL utilizar operações de upsert (INSERT ... ON DUPLICATE KEY UPDATE) para evitar duplicatas na tabela de fatos.
5. IF o Pipeline_ETL encontrar um registro com Código_IBGE inválido ou ausente durante a transformação, THEN THE Pipeline_ETL SHALL registrar o registro problemático em uma tabela de quarentena e prosseguir o processamento dos demais registros.
6. THE Pipeline_ETL SHALL registrar em log o número de registros extraídos, transformados, carregados com sucesso e enviados para quarentena ao final de cada execução.
7. IF uma execução do Pipeline_ETL falhar por erro de conectividade com a Fonte_Governamental, THEN THE Pipeline_ETL SHALL realizar até 3 tentativas com intervalo exponencial antes de registrar a falha e notificar o operador.

---

### Requisito 5: Exposição da API REST

**User Story:** Como desenvolvedor frontend, quero uma API REST bem definida que exponha os dados municipais em JSON, para que o Frontend possa consumir os dados de forma previsível e eficiente.

#### Critérios de Aceite

1. THE API SHALL expor todos os endpoints sob o prefixo de versão `/api/v1/`.
2. THE API SHALL retornar todas as respostas no formato `application/json` com encoding UTF-8.
3. WHEN a API receber uma requisição com Código_IBGE em formato inválido (diferente de 7 dígitos numéricos), THE API SHALL retornar o código HTTP 400 com uma mensagem de erro descritiva indicando o formato esperado.
4. THE API SHALL implementar cache de resposta com TTL de no mínimo 1 hora para o endpoint de Série_Histórica, reduzindo a carga sobre o Banco_de_Dados para consultas repetidas do mesmo município.
5. WHEN a API receber uma requisição para o endpoint de Série_Histórica, THE API SHALL retornar a resposta em no máximo 500ms para municípios com até 30 anos de histórico e 50 Indicadores, excluindo latência de rede.
6. THE API SHALL expor um endpoint de health check em `/api/v1/health` que retorne o código HTTP 200 e o status de conectividade com o Banco_de_Dados.
7. IF o Banco_de_Dados estiver indisponível, THEN THE API SHALL retornar o código HTTP 503 com uma mensagem de erro descritiva em todos os endpoints de dados.

---

### Requisito 6: Performance e Resiliência da Aplicação Web

**User Story:** Como cidadão, quero que o portal carregue rapidamente e funcione de forma estável, para que eu possa consultar os dados sem frustrações mesmo em conexões mais lentas.

#### Critérios de Aceite

1. THE Frontend SHALL carregar a página inicial com First Contentful Paint (FCP) inferior a 1,5 segundos em conexão de 4G simulada (10 Mbps).
2. THE Frontend SHALL consumir dados exclusivamente da API interna, sem realizar nenhuma requisição direta a Fontes_Governamentais externas em tempo de execução.
3. WHERE o navegador do usuário suportar Service Workers, THE Frontend SHALL implementar cache de assets estáticos para permitir carregamento offline da interface.
4. WHEN o usuário navegar para a página de Dashboard de um município já visitado na mesma sessão, THE Frontend SHALL exibir os dados em cache local sem realizar nova requisição à API, desde que o cache não tenha expirado.
5. THE Frontend SHALL implementar paginação ou virtualização de lista nas sugestões do Autocomplete para garantir que a renderização de até 10 sugestões não cause degradação perceptível de performance na interface.
