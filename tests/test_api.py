import asyncio
import csv
import io
import json

from starlette.requests import Request


def test_health_endpoint_returns_ok(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_project_list_filters_and_paginates(client):
    first_page = client.get(
        "/api/projetos",
        params={"campus": "macapa", "pagina": 1, "por_pagina": 1},
    )
    second_page = client.get(
        "/api/projetos",
        params={"campus": "macapa", "pagina": 2, "por_pagina": 1},
    )
    accent_insensitive_search = client.get(
        "/api/projetos",
        params={"titulo": "agua"},
    )

    assert first_page.status_code == 200
    assert first_page.json()["total_registros"] == 2
    assert first_page.json()["total_paginas"] == 2
    assert len(first_page.json()["resultados"]) == 1
    assert second_page.json()["resultados"][0]["titulo"] == "Energia limpa"
    assert accent_insensitive_search.json()["total_registros"] == 1
    assert accent_insensitive_search.json()["resultados"][0]["titulo"] == "Pesquisa de água"


def test_quality_endpoint_reports_current_rows_and_unknown_import_metadata(client):
    response = client.get("/api/projetos/qualidade")

    assert response.status_code == 200
    data = response.json()
    assert data["total_registros"] == 3
    assert data["ultima_atualizacao"] is None
    assert data["registros_importados"] is None
    missing_groups = next(
        field for field in data["campos_sem_preenchimento"]
        if field["campo"] == "Grupo de pesquisa"
    )
    assert missing_groups["registros"] == 2


def test_csv_export_is_utf8_and_respects_filters(client):
    response = client.get("/api/projetos/exportar", params={"campus": "macapa"})

    assert response.status_code == 200
    assert response.content.startswith(b"\xef\xbb\xbf")
    rows = list(csv.reader(io.StringIO(response.content.decode("utf-8-sig")), delimiter=";"))
    assert rows[0] == [
        "Título",
        "Campus",
        "Edital",
        "Ano",
        "Situação",
        "Área de conhecimento",
        "Grupo de pesquisa",
        "Período de execução",
    ]
    assert len(rows) == 3
    assert "Coordenador Sintético" not in response.text


def test_project_details_returns_404_for_missing_id(client):
    response = client.get("/api/projetos/999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Projeto não encontrado."


def test_unexpected_error_response_does_not_expose_exception(application, caplog):
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/api/test",
            "headers": [],
            "query_string": b"",
            "server": ("testserver", 80),
            "client": ("testclient", 1),
            "scheme": "http",
            "http_version": "1.1",
            "root_path": "",
            "asgi": {"version": "3.0"},
        }
    )

    try:
        raise RuntimeError("synthetic internal exception")
    except RuntimeError as exception:
        response = asyncio.run(application.erro_generico(request, exception))

    body = json.loads(response.body)
    assert response.status_code == 500
    assert body == {"detail": "Erro interno do servidor."}
    assert "synthetic internal exception" not in response.body.decode("utf-8")
    assert "synthetic internal exception" in caplog.text
