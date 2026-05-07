#!/usr/bin/env python3
"""
fetch_municipios.py
-------------------
Busca todos os municípios brasileiros na API do IBGE e gera o arquivo
seed_municipios.sql com instruções INSERT IGNORE em lotes de 100 registros.

Uso:
    python fetch_municipios.py

Saída:
    seed_municipios.sql (no mesmo diretório deste script)

API utilizada:
    https://servicodados.ibge.gov.br/api/v1/localidades/municipios
"""

import gzip
import json
import os
import sys
import urllib.request
import urllib.error
from datetime import datetime

IBGE_API_URL = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios"
OUTPUT_FILE = os.path.join(os.path.dirname(__file__), "seed_municipios.sql")
BATCH_SIZE = 100


def fetch_municipios() -> list[dict]:
    """Busca todos os municípios na API do IBGE e retorna a lista de objetos."""
    print(f"Buscando municípios em: {IBGE_API_URL}")
    try:
        req = urllib.request.Request(
            IBGE_API_URL,
            headers={
                "Accept": "application/json",
                # Solicita resposta sem compressão para simplificar a leitura.
                # Caso o servidor ignore e retorne gzip mesmo assim, o bloco
                # abaixo trata a descompressão automaticamente.
                "Accept-Encoding": "identity",
            },
        )
        with urllib.request.urlopen(req, timeout=30) as response:
            raw_bytes = response.read()
            # Detecta gzip pelo magic number (0x1f 0x8b) e descomprime se necessário
            if raw_bytes[:2] == b"\x1f\x8b":
                raw_bytes = gzip.decompress(raw_bytes)
            data = json.loads(raw_bytes.decode("utf-8"))
    except urllib.error.URLError as exc:
        print(f"ERRO: Falha ao conectar à API do IBGE: {exc}", file=sys.stderr)
        sys.exit(1)
    except json.JSONDecodeError as exc:
        print(f"ERRO: Resposta inválida da API do IBGE: {exc}", file=sys.stderr)
        sys.exit(1)

    print(f"Total de municípios recebidos: {len(data)}")
    return data


def parse_municipio(item: dict) -> tuple[str, str, str] | None:
    """
    Extrai (codigo_ibge, nome, uf) de um objeto retornado pela API do IBGE.

    Caminho principal (maioria dos municípios):
        microrregiao.mesorregiao.UF.sigla

    Caminho alternativo (municípios com microrregiao=null, ex: Boa Esperança do Norte/MT):
        regiao-imediata.regiao-intermediaria.UF.sigla
    """
    try:
        codigo_ibge = str(item["id"]).zfill(7)
        nome = item["nome"]

        # Caminho principal
        if item.get("microrregiao") is not None:
            uf = item["microrregiao"]["mesorregiao"]["UF"]["sigla"]
        else:
            # Fallback para municípios sem microrregiao definida
            uf = item["regiao-imediata"]["regiao-intermediaria"]["UF"]["sigla"]

        return codigo_ibge, nome, uf
    except (KeyError, TypeError) as exc:
        print(f"AVISO: Registro ignorado por estrutura inesperada: {item} — {exc}")
        return None


def escape_sql_string(value: str) -> str:
    """Escapa aspas simples para uso seguro em strings SQL."""
    return value.replace("'", "\\'")


def generate_sql(municipios: list[tuple[str, str, str]]) -> str:
    """Gera o conteúdo SQL com INSERTs em lotes de BATCH_SIZE registros."""
    lines = []
    lines.append("-- =============================================================================")
    lines.append("-- Portal de Transparência Municipal — Seed: municipios")
    lines.append(f"-- Gerado em: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    lines.append(f"-- Total de municípios: {len(municipios)}")
    lines.append("-- Fonte: https://servicodados.ibge.gov.br/api/v1/localidades/municipios")
    lines.append("-- =============================================================================")
    lines.append("")
    lines.append("USE portal_transparencia;")
    lines.append("")

    for batch_start in range(0, len(municipios), BATCH_SIZE):
        batch = municipios[batch_start : batch_start + BATCH_SIZE]
        lines.append("INSERT IGNORE INTO municipios (codigo_ibge, nome, uf) VALUES")

        value_rows = []
        for codigo_ibge, nome, uf in batch:
            nome_escaped = escape_sql_string(nome)
            uf_escaped = escape_sql_string(uf)
            value_rows.append(f"    ('{codigo_ibge}', '{nome_escaped}', '{uf_escaped}')")

        lines.append(",\n".join(value_rows) + ";")
        lines.append("")

    return "\n".join(lines)


def main() -> None:
    raw_data = fetch_municipios()

    municipios: list[tuple[str, str, str]] = []
    for item in raw_data:
        parsed = parse_municipio(item)
        if parsed is not None:
            municipios.append(parsed)

    # Ordena por código IBGE para saída determinística
    municipios.sort(key=lambda x: x[0])

    sql_content = generate_sql(municipios)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(sql_content)

    print(f"Arquivo gerado com sucesso: {OUTPUT_FILE}")
    print(f"Municípios inseridos: {len(municipios)}")


if __name__ == "__main__":
    main()
