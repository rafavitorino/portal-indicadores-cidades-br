-- =============================================================================
-- Portal de Transparência Municipal — Schema MySQL
-- =============================================================================
-- Criação do banco de dados e todas as tabelas do sistema.
-- Versão: 1.0
-- =============================================================================

CREATE DATABASE IF NOT EXISTS portal_transparencia
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE portal_transparencia;

-- -----------------------------------------------------------------------------
-- Tabela de municípios (dimensão principal)
-- Chave relacional central de todo o sistema: codigo_ibge (CHAR(7))
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS municipios (
    codigo_ibge   CHAR(7)      NOT NULL,
    nome          VARCHAR(100) NOT NULL,
    uf            CHAR(2)      NOT NULL,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (codigo_ibge)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela de metadados de indicadores (dimensão)
-- Armazena nome, categoria, unidade, fonte e descrição de cada indicador.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS indicadores (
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

-- -----------------------------------------------------------------------------
-- Tabela de fatos (série histórica)
-- Relaciona município × indicador × ano → valor numérico.
-- Constraints:
--   - UNIQUE KEY uq_fato: garante unicidade de (codigo_ibge, indicador_id, ano)
--   - INDEX idx_ibge_ano: otimiza consultas de série histórica por município e ano
--   - FK para municipios(codigo_ibge): integridade referencial do município
--   - FK para indicadores(id): integridade referencial do indicador
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fatos_indicadores (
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
    CONSTRAINT fk_fatos_municipio
        FOREIGN KEY (codigo_ibge)  REFERENCES municipios(codigo_ibge)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_fatos_indicador
        FOREIGN KEY (indicador_id) REFERENCES indicadores(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela de quarentena do ETL
-- Registra dados rejeitados durante a transformação para análise posterior.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS etl_quarentena (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    execucao_id   BIGINT UNSIGNED NOT NULL,
    fonte         VARCHAR(100)    NOT NULL,
    dado_raw      JSON            NOT NULL,
    motivo        VARCHAR(500)    NOT NULL,
    created_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_execucao (execucao_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela de log de execuções do ETL
-- Rastreia cada execução do pipeline com contagens e status.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS etl_execucoes (
    id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    fonte                   VARCHAR(100)    NOT NULL,
    iniciado_em             TIMESTAMP       NOT NULL,
    concluido_em            TIMESTAMP       NULL DEFAULT NULL,
    status                  ENUM('em_andamento', 'sucesso', 'falha') NOT NULL DEFAULT 'em_andamento',
    registros_extraidos     INT UNSIGNED    DEFAULT 0,
    registros_transformados INT UNSIGNED    DEFAULT 0,
    registros_carregados    INT UNSIGNED    DEFAULT 0,
    registros_quarentena    INT UNSIGNED    DEFAULT 0,
    erro_mensagem           TEXT,
    PRIMARY KEY (id),
    INDEX idx_fonte_status (fonte, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
