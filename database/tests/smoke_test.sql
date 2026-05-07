-- =============================================================================
-- Portal de Transparência Municipal — Smoke Tests do Schema
-- =============================================================================
-- Execute este script após aplicar o schema e os seeds para verificar que
-- a estrutura do banco de dados está correta.
--
-- Uso:
--     mysql -u <usuario> -p portal_transparencia < database/tests/smoke_test.sql
--
-- Para testes programáticos com saída PASS/FAIL, use smoke_test.py.
-- =============================================================================

USE portal_transparencia;

-- =============================================================================
-- VERIFICAÇÃO 1: Todas as 5 tabelas existem
-- =============================================================================
SELECT 'VERIFICAÇÃO 1: Existência das tabelas' AS teste;

SELECT
    TABLE_NAME AS tabela,
    CASE WHEN TABLE_NAME IS NOT NULL THEN 'EXISTE' ELSE 'NÃO EXISTE' END AS status
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME IN ('municipios', 'indicadores', 'fatos_indicadores', 'etl_quarentena', 'etl_execucoes')
ORDER BY TABLE_NAME;

-- Deve retornar exatamente 5 linhas
SELECT
    COUNT(*) AS total_tabelas,
    CASE WHEN COUNT(*) = 5 THEN 'PASS' ELSE 'FAIL — esperado 5 tabelas' END AS resultado
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME IN ('municipios', 'indicadores', 'fatos_indicadores', 'etl_quarentena', 'etl_execucoes');

-- =============================================================================
-- VERIFICAÇÃO 2: Chaves primárias estão corretamente definidas
-- =============================================================================
SELECT 'VERIFICAÇÃO 2: Chaves primárias' AS teste;

SELECT
    TABLE_NAME AS tabela,
    COLUMN_NAME AS coluna_pk,
    'PASS' AS resultado
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND CONSTRAINT_NAME = 'PRIMARY'
  AND TABLE_NAME IN ('municipios', 'indicadores', 'fatos_indicadores', 'etl_quarentena', 'etl_execucoes')
ORDER BY TABLE_NAME;

-- Verifica PK de municipios é codigo_ibge
SELECT
    CASE
        WHEN COUNT(*) = 1 THEN 'PASS — municipios.codigo_ibge é PK'
        ELSE 'FAIL — municipios.codigo_ibge não é PK'
    END AS resultado
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME = 'municipios'
  AND CONSTRAINT_NAME = 'PRIMARY'
  AND COLUMN_NAME = 'codigo_ibge';

-- =============================================================================
-- VERIFICAÇÃO 3: Foreign keys em fatos_indicadores
-- =============================================================================
SELECT 'VERIFICAÇÃO 3: Foreign keys em fatos_indicadores' AS teste;

SELECT
    CONSTRAINT_NAME AS constraint_name,
    COLUMN_NAME AS coluna,
    REFERENCED_TABLE_NAME AS tabela_referenciada,
    REFERENCED_COLUMN_NAME AS coluna_referenciada,
    'PASS' AS resultado
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME = 'fatos_indicadores'
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY CONSTRAINT_NAME;

-- Verifica FK para municipios
SELECT
    CASE
        WHEN COUNT(*) >= 1 THEN 'PASS — FK codigo_ibge → municipios existe'
        ELSE 'FAIL — FK codigo_ibge → municipios não encontrada'
    END AS resultado
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME = 'fatos_indicadores'
  AND COLUMN_NAME = 'codigo_ibge'
  AND REFERENCED_TABLE_NAME = 'municipios';

-- Verifica FK para indicadores
SELECT
    CASE
        WHEN COUNT(*) >= 1 THEN 'PASS — FK indicador_id → indicadores existe'
        ELSE 'FAIL — FK indicador_id → indicadores não encontrada'
    END AS resultado
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME = 'fatos_indicadores'
  AND COLUMN_NAME = 'indicador_id'
  AND REFERENCED_TABLE_NAME = 'indicadores';

-- =============================================================================
-- VERIFICAÇÃO 4: UNIQUE KEY uq_fato existe em fatos_indicadores
-- =============================================================================
SELECT 'VERIFICAÇÃO 4: UNIQUE KEY uq_fato' AS teste;

SELECT
    CASE
        WHEN COUNT(*) = 3 THEN 'PASS — uq_fato(codigo_ibge, indicador_id, ano) existe'
        ELSE 'FAIL — uq_fato não encontrada ou incompleta'
    END AS resultado
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME = 'fatos_indicadores'
  AND CONSTRAINT_NAME = 'uq_fato'
  AND COLUMN_NAME IN ('codigo_ibge', 'indicador_id', 'ano');

-- =============================================================================
-- VERIFICAÇÃO 5: Índice composto idx_ibge_ano existe
-- =============================================================================
SELECT 'VERIFICAÇÃO 5: Índice composto idx_ibge_ano' AS teste;

SELECT
    CASE
        WHEN COUNT(*) = 2 THEN 'PASS — idx_ibge_ano(codigo_ibge, ano) existe'
        ELSE 'FAIL — idx_ibge_ano não encontrado ou incompleto'
    END AS resultado
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = 'portal_transparencia'
  AND TABLE_NAME = 'fatos_indicadores'
  AND INDEX_NAME = 'idx_ibge_ano'
  AND COLUMN_NAME IN ('codigo_ibge', 'ano');

-- =============================================================================
-- VERIFICAÇÃO 6: Tabela municipios tem registros (após seed)
-- =============================================================================
SELECT 'VERIFICAÇÃO 6: Tabela municipios tem registros' AS teste;

SELECT
    COUNT(*) AS total_municipios,
    CASE
        WHEN COUNT(*) > 0 THEN 'PASS — municipios populada'
        ELSE 'FAIL — municipios está vazia (execute o seed)'
    END AS resultado
FROM municipios;

-- =============================================================================
-- VERIFICAÇÃO 7: Tabela indicadores tem registros (após seed)
-- =============================================================================
SELECT 'VERIFICAÇÃO 7: Tabela indicadores tem registros' AS teste;

SELECT
    COUNT(*) AS total_indicadores,
    CASE
        WHEN COUNT(*) > 0 THEN 'PASS — indicadores populada'
        ELSE 'FAIL — indicadores está vazia (execute o seed)'
    END AS resultado
FROM indicadores;

-- Verifica que há indicadores em todas as 4 categorias
SELECT
    categoria,
    COUNT(*) AS total,
    CASE WHEN COUNT(*) >= 3 THEN 'PASS' ELSE 'FAIL — menos de 3 indicadores' END AS resultado
FROM indicadores
GROUP BY categoria
ORDER BY categoria;

-- =============================================================================
-- VERIFICAÇÃO 8: Violação de UNIQUE KEY uq_fato é rejeitada
-- =============================================================================
SELECT 'VERIFICAÇÃO 8: Rejeição de violação de unicidade (uq_fato)' AS teste;

-- Prepara dados de teste
-- Usa um município e indicador existentes no seed
SET @test_ibge = (SELECT codigo_ibge FROM municipios LIMIT 1);
SET @test_indicador = (SELECT id FROM indicadores LIMIT 1);
SET @test_ano = 1900; -- Ano improvável de já existir

-- Insere o primeiro registro (deve ter sucesso)
INSERT INTO fatos_indicadores (codigo_ibge, indicador_id, ano, valor)
VALUES (@test_ibge, @test_indicador, @test_ano, 99.9999);

SELECT 'Primeiro INSERT: PASS — inserido com sucesso' AS resultado;

-- Tenta inserir duplicata (deve falhar com erro 1062)
BEGIN;
    -- Usamos um bloco para capturar o erro sem abortar o script
    INSERT IGNORE INTO fatos_indicadores (codigo_ibge, indicador_id, ano, valor)
    VALUES (@test_ibge, @test_indicador, @test_ano, 88.8888);

    SELECT
        CASE
            WHEN ROW_COUNT() = 0 THEN 'PASS — INSERT IGNORE rejeitou duplicata (uq_fato)'
            ELSE 'FAIL — duplicata foi inserida (constraint uq_fato não está funcionando)'
        END AS resultado;
COMMIT;

-- Limpa os dados de teste
DELETE FROM fatos_indicadores
WHERE codigo_ibge = @test_ibge
  AND indicador_id = @test_indicador
  AND ano = @test_ano;

SELECT 'Limpeza dos dados de teste: OK' AS resultado;

-- =============================================================================
-- VERIFICAÇÃO 9: FK inválida em fatos_indicadores é rejeitada
-- =============================================================================
SELECT 'VERIFICAÇÃO 9: Rejeição de FK inválida (codigo_ibge inexistente)' AS teste;

SET @fake_ibge = '0000000'; -- Código IBGE que não existe na tabela municipios
SET @test_indicador2 = (SELECT id FROM indicadores LIMIT 1);

-- Garante que o código fake não existe
DELETE FROM municipios WHERE codigo_ibge = @fake_ibge;

-- Tenta inserir com FK inválida (deve falhar)
BEGIN;
    INSERT IGNORE INTO fatos_indicadores (codigo_ibge, indicador_id, ano, valor)
    VALUES (@fake_ibge, @test_indicador2, 2020, 50.0);

    SELECT
        CASE
            WHEN ROW_COUNT() = 0 THEN 'PASS — INSERT IGNORE rejeitou FK inválida (codigo_ibge inexistente)'
            ELSE 'FAIL — FK inválida foi aceita (constraint de FK não está funcionando)'
        END AS resultado;
COMMIT;

-- =============================================================================
-- RESUMO FINAL
-- =============================================================================
SELECT '=== SMOKE TESTS CONCLUÍDOS ===' AS resumo;
SELECT 'Para resultados detalhados com PASS/FAIL automatizados, execute: python database/tests/smoke_test.py' AS instrucao;
