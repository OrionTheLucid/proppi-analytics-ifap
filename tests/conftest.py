import os
import sys

import pytest


@pytest.fixture(scope="session")
def application(tmp_path_factory):
    database_path = tmp_path_factory.mktemp("proppi-tests") / "test.db"
    previous_database_url = os.environ.get("DATABASE_URL")
    os.environ["DATABASE_URL"] = f"sqlite:///{database_path.as_posix()}"

    for module_name in ("main", "models", "database"):
        sys.modules.pop(module_name, None)

    database_module = None
    try:
        import database as database_module
        import main

        yield main
    finally:
        if database_module is not None:
            database_module.engine.dispose()

        for module_name in ("main", "models", "database"):
            sys.modules.pop(module_name, None)

        if previous_database_url is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = previous_database_url


@pytest.fixture
def client(application):
    session = sys.modules["database"].Sessionlocal()
    try:
        session.query(application.models.MetadadoImportacao).delete()
        session.query(application.models.ProjetoModel).delete(
            synchronize_session=False
        )
        session.add_all(
            [
                application.models.ProjetoModel(
                    titulo="Pesquisa de água",
                    resumo="Projeto de teste A",
                    edital="Edital Água",
                    ano_edital=2025,
                    campus="Macapá (MCP)",
                    area_conhecimento="Recursos Hídricos",
                    grupo_pesquisa="Grupo Hídrico",
                    coordenador="Coordenador Sintético A",
                    periodo_execucao="2025-2026",
                    situacao_atual="Em andamento",
                ),
                application.models.ProjetoModel(
                    titulo="Tecnologia social",
                    resumo="Projeto de teste B",
                    edital="Edital Social",
                    ano_edital=2024,
                    campus="Santana (STN)",
                    area_conhecimento="Ciências Sociais",
                    grupo_pesquisa="-",
                    coordenador="Coordenador Sintético B",
                    periodo_execucao="2024-2025",
                    situacao_atual="Concluído",
                ),
                application.models.ProjetoModel(
                    titulo="Energia limpa",
                    resumo="Projeto de teste C",
                    edital="Edital Energia",
                    ano_edital=2025,
                    campus="MCP",
                    area_conhecimento="Engenharia",
                    grupo_pesquisa=None,
                    coordenador="Coordenador Sintético C",
                    periodo_execucao="2025-2027",
                    situacao_atual="Em andamento",
                ),
            ]
        )
        session.commit()
    finally:
        session.close()

    from fastapi.testclient import TestClient

    with TestClient(application.app) as test_client:
        yield test_client
