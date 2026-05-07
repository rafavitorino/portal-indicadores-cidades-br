#!/usr/bin/env python3
"""
smoke_test.py
-------------
Testes de fumaça programáticos para o schema do Portal de Transparência Municipal.

Conecta ao banco de dados MySQL usando variáveis de ambiente e executa verificações
de estrutura, integridade e dados, imprimindo PASS/FAIL para cada verificação.

Uso:
    DB_HOST=localhost DB_PORT=3306 DB_USER=root DB_PASSWORD=senha DB_NAME=portal_transparencia \
        python database/tests/smoke_test.py

Variáveis de ambiente:
    DB_HOST      — Host do MySQL (padrão: localhost)
    DB_PORT      — Porta do MySQL (padrão: 3306)
    DB_USER      — Usuário do MySQL (obrigatório)
    DB_PASSWORD  — Senha do MySQL (obrigatório)
    DB_NAME      — Nome do banco de dados (padrão: portal_transparencia)

Saída:
    Imprime PASS ou FAIL para cada verificação.
    Sai com código 1 se qualquer verificação falhar.
"""

import os
import sys

try:
    import mysql.connector
    from mysql.connector import Error as MySQLError
except ImportError:
    print("ERRO: mysql-connector-python não está instalado.")
    print("Instale com: pip install mysql-connector-python")
    sys.exit(1)


# ---------------------------------------------------------------------------
# Configuração da conexão via variáveis de ambiente
# ---------------------------------------------------------------------------
DB_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "port": int(os.environ.get("DB_PORT", "3306")),
    "user": os.environ.get("DB_USER", ""),
    "password": os.environ.get("DB_PASSWORD", ""),
    "database": os.environ.get("DB_NAME", "portal_transparencia"),
    "charset": "utf8mb4",
    "use_unicode": True,
    "autocommit": False,
}

REQUIRED_TABLES = {
    "municipios",
    "indicadores",
    "fatos_indicadores",
    "etl_quarentena",
    "etl_execucoes",
}

CATEGORIES = {"educacao", "saude", "seguranca", "saneamento"}
MIN_INDICATORS_PER_CATEGORY = 3


# ---------------------------------------------------------------------------
# Utilitários de relatório
# ---------------------------------------------------------------------------
results: list[tuple[str, bool, str]] = []


def check(name: str, passed: bool, detail: str = "") -> bool:
    """Registra e imprime o resultado de uma verificação."""
    status = "PASS" if passed else "FAIL"
    message = f"[{status}] {name}"
    if detail:
        message += f" — {detail}"
    print(message)
    results.append((name, passed, detail))
    return passed


# ---------------------------------------------------------------------------
# Verificações
# ---------------------------------------------------------------------------

def verify_tables_exist(cursor) -> None:
    """Verificação 1: Todas as 5 tabelas existem."""
    cursor.execute(
        """
        SELECT TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = %s
          AND TABLE_NAME IN ('municipios', 'indicadores', 'fatos_indicadores',
                             'etl_quarentena', 'etl_execucoes')
        """,
        (DB_CONFIG["database"],),
    )
    found = {row[0] for row in cursor.fetchall()}
    missing = REQUIRED_TABLES - found

    check(
        "Todas as 5 tabelas existem",
        len(missing) == 0,
        f"Faltando: {missing}" if missing else f"Encontradas: {found}",
    )


def verify_primary_keys(cursor) -> None:
    """Verificação 2: Chaves primárias estão corretamente definidas."""
    expected_pks = {
        "municipios": "codigo_ibge",
        "indicadores": "id",
        "fatos_indicadores": "id",
        "etl_quarentena": "id",
        "etl_execucoes": "id",
    }

    cursor.execute(
        """
        SELECT TABLE_NAME, COLUMN_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = %s
          AND CONSTRAINT_NAME = 'PRIMARY'
          AND TABLE_NAME IN ('municipios', 'indicadores', 'fatos_indicadores',
                             'etl_quarentena', 'etl_execucoes')
        """,
        (DB_CONFIG["database"],),
    )
    actual_pks = {row[0]: row[1] for row in cursor.fetchall()}

    for table, expected_col in expected_pks.items():
        actual_col = actual_pks.get(table)
        check(
            f"PK de '{table}' é '{expected_col}'",
            actual_col == expected_col,
            f"encontrado: '{actual_col}'" if actual_col != expected_col else "",
        )


def verify_foreign_keys(cursor) -> None:
    """Verificação 3: Foreign keys em fatos_indicadores."""
    cursor.execute(
        """
        SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = %s
          AND TABLE_NAME = 'fatos_indicadores'
          AND REFERENCED_TABLE_NAME IS NOT NULL
        """,
        (DB_CONFIG["database"],),
    )
    fks = {row[0]: (row[1], row[2]) for row in cursor.fetchall()}

    # FK: codigo_ibge → municipios(codigo_ibge)
    ibge_fk = fks.get("codigo_ibge")
    check(
        "FK fatos_indicadores.codigo_ibge → municipios(codigo_ibge)",
        ibge_fk == ("municipios", "codigo_ibge"),
        f"encontrado: {ibge_fk}" if ibge_fk != ("municipios", "codigo_ibge") else "",
    )

    # FK: indicador_id → indicadores(id)
    ind_fk = fks.get("indicador_id")
    check(
        "FK fatos_indicadores.indicador_id → indicadores(id)",
        ind_fk == ("indicadores", "id"),
        f"encontrado: {ind_fk}" if ind_fk != ("indicadores", "id") else "",
    )


def verify_unique_constraint(cursor) -> None:
    """Verificação 4: UNIQUE KEY uq_fato existe em fatos_indicadores."""
    cursor.execute(
        """
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = %s
          AND TABLE_NAME = 'fatos_indicadores'
          AND CONSTRAINT_NAME = 'uq_fato'
        ORDER BY ORDINAL_POSITION
        """,
        (DB_CONFIG["database"],),
    )
    columns = [row[0] for row in cursor.fetchall()]
    expected = ["codigo_ibge", "indicador_id", "ano"]

    check(
        "UNIQUE KEY uq_fato(codigo_ibge, indicador_id, ano) existe",
        columns == expected,
        f"encontrado: {columns}" if columns != expected else "",
    )


def verify_composite_index(cursor) -> None:
    """Verificação 5: Índice composto idx_ibge_ano existe."""
    cursor.execute(
        """
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = %s
          AND TABLE_NAME = 'fatos_indicadores'
          AND INDEX_NAME = 'idx_ibge_ano'
        ORDER BY SEQ_IN_INDEX
        """,
        (DB_CONFIG["database"],),
    )
    columns = [row[0] for row in cursor.fetchall()]
    expected = ["codigo_ibge", "ano"]

    check(
        "INDEX idx_ibge_ano(codigo_ibge, ano) existe",
        columns == expected,
        f"encontrado: {columns}" if columns != expected else "",
    )


def verify_municipios_populated(cursor) -> None:
    """Verificação 6: Tabela municipios tem registros."""
    cursor.execute("SELECT COUNT(*) FROM municipios")
    count = cursor.fetchone()[0]

    check(
        "Tabela municipios tem registros (seed aplicado)",
        count > 0,
        f"total: {count} municípios",
    )


def verify_indicadores_populated(cursor) -> None:
    """Verificação 7: Tabela indicadores tem registros em todas as categorias."""
    cursor.execute("SELECT COUNT(*) FROM indicadores")
    total = cursor.fetchone()[0]

    check(
        "Tabela indicadores tem registros (seed aplicado)",
        total > 0,
        f"total: {total} indicadores",
    )

    cursor.execute(
        "SELECT categoria, COUNT(*) FROM indicadores GROUP BY categoria"
    )
    by_category = {row[0]: row[1] for row in cursor.fetchall()}

    for cat in CATEGORIES:
        count = by_category.get(cat, 0)
        check(
            f"Categoria '{cat}' tem pelo menos {MIN_INDICATORS_PER_CATEGORY} indicadores",
            count >= MIN_INDICATORS_PER_CATEGORY,
            f"encontrado: {count}",
        )


def verify_unique_constraint_enforced(cursor, conn) -> None:
    """Verificação 8: Violação de uq_fato é rejeitada pelo banco."""
    # Obtém um município e indicador existentes
    cursor.execute("SELECT codigo_ibge FROM municipios LIMIT 1")
    row = cursor.fetchone()
    if row is None:
        check(
            "Rejeição de duplicata (uq_fato) — pré-condição",
            False,
            "Tabela municipios está vazia; execute o seed primeiro",
        )
        return

    test_ibge = row[0]
    cursor.execute("SELECT id FROM indicadores LIMIT 1")
    row = cursor.fetchone()
    if row is None:
        check(
            "Rejeição de duplicata (uq_fato) — pré-condição",
            False,
            "Tabela indicadores está vazia; execute o seed primeiro",
        )
        return

    test_indicador_id = row[0]
    test_ano = 1800  # Ano improvável de já existir

    # Limpa qualquer resíduo de execuções anteriores
    cursor.execute(
        "DELETE FROM fatos_indicadores WHERE codigo_ibge = %s AND indicador_id = %s AND ano = %s",
        (test_ibge, test_indicador_id, test_ano),
    )
    conn.commit()

    # Insere o primeiro registro
    cursor.execute(
        "INSERT INTO fatos_indicadores (codigo_ibge, indicador_id, ano, valor) VALUES (%s, %s, %s, %s)",
        (test_ibge, test_indicador_id, test_ano, 99.9999),
    )
    conn.commit()

    # Tenta inserir duplicata — deve falhar
    duplicate_rejected = False
    try:
        cursor.execute(
            "INSERT INTO fatos_indicadores (codigo_ibge, indicador_id, ano, valor) VALUES (%s, %s, %s, %s)",
            (test_ibge, test_indicador_id, test_ano, 88.8888),
        )
        conn.commit()
        # Se chegou aqui, a duplicata foi aceita (FAIL)
    except MySQLError as exc:
        if exc.errno == 1062:  # ER_DUP_ENTRY
            duplicate_rejected = True
            conn.rollback()
        else:
            conn.rollback()
            raise

    check(
        "Inserção duplicada em fatos_indicadores é rejeitada (uq_fato)",
        duplicate_rejected,
        "errno 1062 (ER_DUP_ENTRY) recebido corretamente" if duplicate_rejected else "duplicata foi aceita",
    )

    # Limpa os dados de teste
    cursor.execute(
        "DELETE FROM fatos_indicadores WHERE codigo_ibge = %s AND indicador_id = %s AND ano = %s",
        (test_ibge, test_indicador_id, test_ano),
    )
    conn.commit()


def verify_fk_constraint_enforced(cursor, conn) -> None:
    """Verificação 9: FK inválida em fatos_indicadores é rejeitada."""
    fake_ibge = "0000000"  # Código que não existe em municipios

    # Garante que o código fake não existe
    cursor.execute("SELECT 1 FROM municipios WHERE codigo_ibge = %s", (fake_ibge,))
    if cursor.fetchone() is not None:
        check(
            "Rejeição de FK inválida (codigo_ibge inexistente) — pré-condição",
            False,
            f"Código IBGE '{fake_ibge}' existe em municipios; escolha outro código para o teste",
        )
        return

    cursor.execute("SELECT id FROM indicadores LIMIT 1")
    row = cursor.fetchone()
    if row is None:
        check(
            "Rejeição de FK inválida — pré-condição",
            False,
            "Tabela indicadores está vazia; execute o seed primeiro",
        )
        return

    test_indicador_id = row[0]

    fk_rejected = False
    try:
        cursor.execute(
            "INSERT INTO fatos_indicadores (codigo_ibge, indicador_id, ano, valor) VALUES (%s, %s, %s, %s)",
            (fake_ibge, test_indicador_id, 2020, 50.0),
        )
        conn.commit()
        # Se chegou aqui, a FK inválida foi aceita (FAIL)
    except MySQLError as exc:
        if exc.errno == 1452:  # ER_NO_REFERENCED_ROW_2
            fk_rejected = True
            conn.rollback()
        else:
            conn.rollback()
            raise

    check(
        f"Inserção com codigo_ibge '{fake_ibge}' (inexistente) é rejeitada por FK",
        fk_rejected,
        "errno 1452 (ER_NO_REFERENCED_ROW_2) recebido corretamente" if fk_rejected else "FK inválida foi aceita",
    )


# ---------------------------------------------------------------------------
# Runner principal
# ---------------------------------------------------------------------------

def main() -> None:
    # Valida variáveis de ambiente obrigatórias
    if not DB_CONFIG["user"]:
        print("ERRO: Variável de ambiente DB_USER não definida.", file=sys.stderr)
        sys.exit(1)

    print("=" * 70)
    print("Portal de Transparência Municipal — Smoke Tests")
    print(f"Banco: {DB_CONFIG['database']} @ {DB_CONFIG['host']}:{DB_CONFIG['port']}")
    print("=" * 70)

    conn = None
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()

        print("\n--- Estrutura do Schema ---")
        verify_tables_exist(cursor)
        verify_primary_keys(cursor)
        verify_foreign_keys(cursor)
        verify_unique_constraint(cursor)
        verify_composite_index(cursor)

        print("\n--- Dados (Seeds) ---")
        verify_municipios_populated(cursor)
        verify_indicadores_populated(cursor)

        print("\n--- Integridade das Constraints ---")
        verify_unique_constraint_enforced(cursor, conn)
        verify_fk_constraint_enforced(cursor, conn)

        cursor.close()

    except MySQLError as exc:
        print(f"\nERRO DE CONEXÃO: {exc}", file=sys.stderr)
        print("Verifique as variáveis de ambiente DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.", file=sys.stderr)
        sys.exit(1)
    finally:
        if conn and conn.is_connected():
            conn.close()

    # Resumo
    total = len(results)
    passed = sum(1 for _, ok, _ in results if ok)
    failed = total - passed

    print("\n" + "=" * 70)
    print(f"RESULTADO: {passed}/{total} verificações passaram")
    if failed > 0:
        print(f"FALHAS ({failed}):")
        for name, ok, detail in results:
            if not ok:
                print(f"  ✗ {name}" + (f" — {detail}" if detail else ""))
    else:
        print("Todas as verificações passaram.")
    print("=" * 70)

    sys.exit(0 if failed == 0 else 1)


if __name__ == "__main__":
    main()
