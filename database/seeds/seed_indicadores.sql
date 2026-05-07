-- =============================================================================
-- Portal de Transparência Municipal — Seed: indicadores
-- =============================================================================
-- Metadados iniciais dos indicadores públicos nas quatro categorias:
-- Educação, Saúde, Segurança e Saneamento.
--
-- Fontes de dados:
--   - IBGE/Censo Demográfico
--   - INEP (Instituto Nacional de Estudos e Pesquisas Educacionais)
--   - DATASUS (Departamento de Informática do SUS)
--   - SNIS (Sistema Nacional de Informações sobre Saneamento)
--   - SINESP (Sistema Nacional de Informações de Segurança Pública)
-- =============================================================================

USE portal_transparencia;

-- -----------------------------------------------------------------------------
-- Categoria: Educação
-- -----------------------------------------------------------------------------
INSERT INTO indicadores (nome, categoria, unidade, fonte, descricao) VALUES
(
    'Taxa de Alfabetização',
    'educacao',
    '%',
    'IBGE/Censo Demográfico',
    'Percentual da população de 15 anos ou mais de idade que sabe ler e escrever pelo menos um bilhete simples no idioma que conhece.'
),
(
    'Taxa de Escolarização Líquida no Ensino Fundamental',
    'educacao',
    '%',
    'IBGE/Censo Demográfico',
    'Percentual de pessoas de 6 a 14 anos de idade que frequentam o ensino fundamental em relação ao total de pessoas nessa faixa etária.'
),
(
    'IDEB — Anos Iniciais do Ensino Fundamental',
    'educacao',
    'pontos',
    'INEP',
    'Índice de Desenvolvimento da Educação Básica para os anos iniciais (1º ao 5º ano) do ensino fundamental, calculado com base no desempenho dos alunos no SAEB e nas taxas de aprovação.'
),
(
    'IDEB — Anos Finais do Ensino Fundamental',
    'educacao',
    'pontos',
    'INEP',
    'Índice de Desenvolvimento da Educação Básica para os anos finais (6º ao 9º ano) do ensino fundamental.'
),
(
    'Taxa de Distorção Idade-Série no Ensino Fundamental',
    'educacao',
    '%',
    'INEP',
    'Percentual de alunos com idade superior à idade recomendada para a série que frequentam no ensino fundamental.'
),
(
    'Média de Anos de Estudo da População Adulta',
    'educacao',
    'anos',
    'IBGE/Censo Demográfico',
    'Média de anos de estudo da população de 25 anos ou mais de idade.'
);

-- -----------------------------------------------------------------------------
-- Categoria: Saúde
-- -----------------------------------------------------------------------------
INSERT INTO indicadores (nome, categoria, unidade, fonte, descricao) VALUES
(
    'Taxa de Mortalidade Infantil',
    'saude',
    'por 1.000 nascidos vivos',
    'DATASUS/SIM',
    'Número de óbitos de crianças menores de 1 ano de idade por 1.000 nascidos vivos, em determinado espaço geográfico e período. Fonte: Sistema de Informações sobre Mortalidade (SIM) e SINASC.'
),
(
    'Cobertura de Atenção Básica',
    'saude',
    '%',
    'DATASUS/CNES',
    'Percentual da população coberta por equipes de Saúde da Família e equipes de Atenção Básica parametrizadas, conforme o Cadastro Nacional de Estabelecimentos de Saúde (CNES).'
),
(
    'Leitos Hospitalares por 1.000 Habitantes',
    'saude',
    'por 1.000 hab.',
    'DATASUS/CNES',
    'Número de leitos hospitalares (SUS e não-SUS) disponíveis por 1.000 habitantes, conforme o Cadastro Nacional de Estabelecimentos de Saúde (CNES).'
),
(
    'Taxa de Mortalidade por Doenças Cardiovasculares',
    'saude',
    'por 100.000 hab.',
    'DATASUS/SIM',
    'Número de óbitos por doenças do aparelho circulatório (CID-10: I00–I99) por 100.000 habitantes.'
),
(
    'Cobertura Vacinal — Tetravalente/Pentavalente',
    'saude',
    '%',
    'DATASUS/SI-PNI',
    'Percentual de crianças menores de 1 ano vacinadas com a vacina tetravalente ou pentavalente (DTP+Hib), conforme o Sistema de Informação do Programa Nacional de Imunizações (SI-PNI).'
),
(
    'Taxa de Internações por Condições Sensíveis à Atenção Básica',
    'saude',
    'por 10.000 hab.',
    'DATASUS/SIH',
    'Número de internações hospitalares por condições sensíveis à atenção básica por 10.000 habitantes, conforme o Sistema de Informações Hospitalares (SIH/SUS).'
);

-- -----------------------------------------------------------------------------
-- Categoria: Segurança
-- -----------------------------------------------------------------------------
INSERT INTO indicadores (nome, categoria, unidade, fonte, descricao) VALUES
(
    'Taxa de Homicídios',
    'seguranca',
    'por 100.000 hab.',
    'SINESP',
    'Número de vítimas de homicídio doloso (incluindo latrocínio) por 100.000 habitantes, conforme registros do Sistema Nacional de Informações de Segurança Pública (SINESP).'
),
(
    'Taxa de Roubos',
    'seguranca',
    'por 100.000 hab.',
    'SINESP',
    'Número de ocorrências de roubo (com violência ou grave ameaça) registradas por 100.000 habitantes, conforme o SINESP.'
),
(
    'Taxa de Furtos',
    'seguranca',
    'por 100.000 hab.',
    'SINESP',
    'Número de ocorrências de furto (sem violência ou grave ameaça) registradas por 100.000 habitantes, conforme o SINESP.'
),
(
    'Taxa de Estupros',
    'seguranca',
    'por 100.000 hab.',
    'SINESP',
    'Número de ocorrências de estupro e estupro de vulnerável registradas por 100.000 habitantes, conforme o SINESP.'
),
(
    'Taxa de Crimes Violentos Letais Intencionais (CVLI)',
    'seguranca',
    'por 100.000 hab.',
    'SINESP',
    'Soma de homicídios dolosos, latrocínios e lesões corporais seguidas de morte por 100.000 habitantes.'
);

-- -----------------------------------------------------------------------------
-- Categoria: Saneamento
-- -----------------------------------------------------------------------------
INSERT INTO indicadores (nome, categoria, unidade, fonte, descricao) VALUES
(
    'Cobertura de Abastecimento de Água',
    'saneamento',
    '%',
    'SNIS',
    'Percentual da população urbana atendida com abastecimento de água tratada pela rede geral, conforme o Sistema Nacional de Informações sobre Saneamento (SNIS).'
),
(
    'Cobertura de Esgotamento Sanitário',
    'saneamento',
    '%',
    'SNIS',
    'Percentual da população urbana atendida com coleta de esgoto sanitário pela rede geral, conforme o SNIS.'
),
(
    'Cobertura de Coleta de Resíduos Sólidos',
    'saneamento',
    '%',
    'SNIS',
    'Percentual da população urbana atendida com serviço regular de coleta de resíduos sólidos domiciliares, conforme o SNIS.'
),
(
    'Índice de Tratamento de Esgoto',
    'saneamento',
    '%',
    'SNIS',
    'Percentual do volume de esgoto coletado que recebe tratamento antes do lançamento no corpo receptor, conforme o SNIS.'
),
(
    'Perdas de Água na Distribuição',
    'saneamento',
    '%',
    'SNIS',
    'Índice de perdas de faturamento no sistema de distribuição de água, calculado como a diferença entre o volume produzido e o volume faturado em relação ao volume produzido, conforme o SNIS.'
),
(
    'Cobertura de Destinação Adequada de Resíduos Sólidos',
    'saneamento',
    '%',
    'SNIS',
    'Percentual dos resíduos sólidos coletados que são destinados a aterros sanitários licenciados (excluindo lixões e aterros controlados), conforme o SNIS.'
);
