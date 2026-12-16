from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, event, or_, text
from typing import List, Literal, Optional
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import models
from database import engine, get_db
import unicodedata
from fastapi.responses import JSONResponse, Response
import csv
import io

# Função Python para remover acentos e converter para minúsculas
def normalizar_texto(texto: str) -> str:
    if not texto:
        return ""
    nfkd = unicodedata.normalize('NFD', str(texto))
    texto_sem_acento = "".join([c for c in nfkd if not unicodedata.combining(c)])
    return texto_sem_acento.lower()

# Registra a função customizada 'normalizar' no SQLite via SQLAlchemy
@event.listens_for(engine, "connect")
def adicionar_funcao_normalizar(dbapi_connection, connection_record):
    dbapi_connection.create_function("normalizar", 1, normalizar_texto)

# 1. Inicializa a aplicação web com o FastAPI e cria as tabelas físicas no banco de dados
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="API PROPPI - IFAP",
    description="Sistema de Gestão e Business Intelligence da Pró-Reitoria de Pesquisa, Pós-graduação e Inovação",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permite qualquer origem por enquanto
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def erro_generico(request, exc):
    print(f"Erro em {request.url}: {exc!r}")
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
        headers={"Access-Control-Allow-Origin": "*"},
    )

# # 2. Definição do Esquema (Pydantic) para validação dos dados de entrada
# class ProjetoCreate(BaseModel):
#     titulo: str
#     resumo: Optional[str] = "-"
#     edital: Optional[str] = "-"
#     ano_edital: Optional[int] = 0
#     coordenador: Optional[str] = "-"
#     area_conhecimento: Optional[str] = "-"
#     grupo_pesquisa: Optional[str] = "-"
#     campus: str
#     periodo_execucao: Optional[str] = "-"
#     situacao_atual: Optional[str] = "-"

# 3. Criando a rota principal (Endpoint raiz "/")
@app.get("/")
def pagina_inicial():
    return {
        "mensagem": "Bem-vindo ao Backend do Sistema PROPPI - IFAP",
        "status": "Online e Operacional",
        "desenvolvedor": "Diretoria de Pesquisa, Pós-graduação e Inovação"
    }

@app.get("/health", include_in_schema=False)
def verificar_saude(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}

# 5. Rota para LISTAR todos os projetos salvos no banco de dados (GET) com os novos filtros
def construir_query_projetos(
    db: Session,
    titulo: Optional[str] = None,
    campus: Optional[str] = None,
    situacao: Optional[str] = None,
    situacao_atual: Optional[str] = None,
    edital: Optional[str] = None,
    ano: Optional[str] = None,
    area: Optional[str] = None,
    grupo_pesquisa: Optional[str] = None,
    coordenador: Optional[str] = None,
):
    query = db.query(models.ProjetoModel)

    if titulo:
     termo = f"%{normalizar_texto(titulo)}%"
     query = query.filter(func.normalizar(models.ProjetoModel.titulo).like(termo))

    if campus:
        # Dicionário de equivalência para mapear buscas parciais para as siglas do IFAP
        MAPEAMENTO_CAMPUS = {
            "macapa": "MCP", "macapa": "MCP", "mcp": "MCP",
            "laranjal": "LRJ", "jari": "LRJ", "lrj": "LRJ",
            "porto": "PTG", "grande": "PTG", "ptg": "PTG",
            "santana": "STN", "stn": "STN",
            "oiapoque": "OPQ", "opq": "OPQ",
            "reitoria": "RE", "re": "RE",
            "pedra": "PBA", "branca": "PBA", "amapari": "PBA", "pba": "PBA"
        }

        # 1. Se o usuário selecionou da lista no formato completo "Macapá (MCP)"
        if "(" in campus and ")" in campus:
            sigla = campus.split("(")[-1].replace(")", "").strip()
            query = query.filter(models.ProjetoModel.campus.ilike(f"%{sigla}%"))
        else:
            termo = campus.lower().strip()
            sigla_encontrada = MAPEAMENTO_CAMPUS.get(termo)

            # 2. Se o que foi digitado (ex: "macap") mapear para uma sigla ("MCP"),
            # busca no banco POR AMBOS (pelo texto digitado OU pela sigla)
            if sigla_encontrada:
                query = query.filter(
                    (models.ProjetoModel.campus.ilike(f"%{campus}%")) |
                    (models.ProjetoModel.campus.ilike(f"%{sigla_encontrada}%"))
                )
            else:
                query = query.filter(models.ProjetoModel.campus.ilike(f"%{campus}%"))

    # Verifica qual dos parâmetros de situação foi preenchido
    filtro_situacao = situacao or situacao_atual
    if filtro_situacao:
        query = query.filter(models.ProjetoModel.situacao_atual.ilike(f"%{filtro_situacao}%"))

    if edital:
     termo = f"%{normalizar_texto(edital)}%"
     query = query.filter(func.normalizar(models.ProjetoModel.edital).like(termo))
        
    if ano:
        # Tenta filtrar tanto por igualdade exata quanto por texto contido, se aplicável
        try:
            ano_int = int(ano)
            query = query.filter(models.ProjetoModel.ano_edital == ano_int)
        except ValueError:
            query = query.filter(models.ProjetoModel.ano_edital.cast(str).ilike(f"%{ano}%"))

    if area:
     termo = f"%{normalizar_texto(area)}%"
     query = query.filter(func.normalizar(models.ProjetoModel.area_conhecimento).like(termo))
     
    if grupo_pesquisa:
        termo_gp = grupo_pesquisa.lower()
        if "sem grupo" in termo_gp or "definido" in termo_gp or termo_gp == "-":
            query = query.filter((models.ProjetoModel.grupo_pesquisa == "-") | (models.ProjetoModel.grupo_pesquisa == None))
        else:
            query = query.filter(models.ProjetoModel.grupo_pesquisa.ilike(f"%{grupo_pesquisa}%"))

    if coordenador:
     termo = f"%{normalizar_texto(coordenador)}%"
     query = query.filter(func.normalizar(models.ProjetoModel.coordenador).like(termo))

    return query


def ordenar_query_projetos(query, ordenar_por: str, direcao: Literal["asc", "desc"]):
    colunas_ordenacao = {
        "id": models.ProjetoModel.id,
        "titulo": models.ProjetoModel.titulo,
        "campus": models.ProjetoModel.campus,
        "edital": models.ProjetoModel.edital,
        "situacao_atual": models.ProjetoModel.situacao_atual,
    }
    coluna_ordenacao = colunas_ordenacao.get(ordenar_por)
    if coluna_ordenacao is None:
        raise HTTPException(status_code=422, detail="Campo de ordenação inválido.")

    ordenacao = coluna_ordenacao.asc() if direcao == "asc" else coluna_ordenacao.desc()
    query = query.order_by(ordenacao)
    if ordenar_por != "id":
        query = query.order_by(models.ProjetoModel.id.asc())
    return query


@app.get("/api/projetos")
def listar_projetos(
    titulo: Optional[str] = Query(None),
    campus: Optional[str] = Query(None),
    situacao: Optional[str] = Query(None),         # Nome enviado pelo frontend
    situacao_atual: Optional[str] = Query(None),   # Compatibilidade com chamadas diretas
    edital: Optional[str] = Query(None),
    ano: Optional[str] = Query(None),              # Aceita string para tratar ano de forma flexível
    area: Optional[str] = Query(None),
    grupo_pesquisa: Optional[str] = Query(None),
    coordenador: Optional[str] = Query(None),
    pagina: int = Query(1, ge=1),
    por_pagina: int = Query(100, ge=1, le=100),
    ordenar_por: str = Query("id"),
    direcao: Literal["asc", "desc"] = Query("asc"),
    limite: Optional[int] = Query(None, ge=1, le=100),  # Compatibilidade com chamadas anteriores
    db: Session = Depends(get_db)
):
    query = construir_query_projetos(
        db, titulo, campus, situacao, situacao_atual, edital, ano, area,
        grupo_pesquisa, coordenador
    )
    total_registros = query.count()
    tamanho_pagina = limite if limite is not None else por_pagina
    query = ordenar_query_projetos(query, ordenar_por, direcao)
    projetos_salvos = query.offset((pagina - 1) * tamanho_pagina).limit(tamanho_pagina).all()
    total_paginas = (total_registros + tamanho_pagina - 1) // tamanho_pagina
    
    return {
        "total_registros": total_registros,
        "resultados": projetos_salvos,
        "pagina": pagina,
        "por_pagina": tamanho_pagina,
        "total_paginas": total_paginas
    }


def proteger_valor_csv(valor) -> str:
    texto = "" if valor is None else str(valor)
    valor_inicial = texto.lstrip(" \t\r\n")
    if valor_inicial.startswith(("=", "+", "-", "@")) and valor_inicial != "-":
        return f"'{texto}"
    return texto


@app.get("/api/projetos/exportar")
def exportar_projetos_csv(
    titulo: Optional[str] = Query(None),
    campus: Optional[str] = Query(None),
    situacao: Optional[str] = Query(None),
    situacao_atual: Optional[str] = Query(None),
    edital: Optional[str] = Query(None),
    ano: Optional[str] = Query(None),
    area: Optional[str] = Query(None),
    grupo_pesquisa: Optional[str] = Query(None),
    coordenador: Optional[str] = Query(None),
    ordenar_por: str = Query("id"),
    direcao: Literal["asc", "desc"] = Query("asc"),
    db: Session = Depends(get_db)
):
    query = construir_query_projetos(
        db, titulo, campus, situacao, situacao_atual, edital, ano, area,
        grupo_pesquisa, coordenador
    )
    projetos = ordenar_query_projetos(query, ordenar_por, direcao).all()

    arquivo = io.StringIO(newline="")
    escritor = csv.writer(arquivo, delimiter=";", lineterminator="\r\n")
    escritor.writerow([
        "Título", "Campus", "Edital", "Ano", "Situação",
        "Área de conhecimento", "Grupo de pesquisa", "Período de execução"
    ])
    for projeto in projetos:
        escritor.writerow([
            proteger_valor_csv(projeto.titulo),
            proteger_valor_csv(projeto.campus),
            proteger_valor_csv(projeto.edital),
            proteger_valor_csv(projeto.ano_edital),
            proteger_valor_csv(projeto.situacao_atual),
            proteger_valor_csv(projeto.area_conhecimento),
            proteger_valor_csv(projeto.grupo_pesquisa),
            proteger_valor_csv(projeto.periodo_execucao),
        ])

    return Response(
        content=arquivo.getvalue().encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="projetos_proppi.csv"'}
    )


def contar_valores_textuais_sem_preenchimento(db: Session, coluna) -> int:
    return db.query(func.count(models.ProjetoModel.id)).filter(
        or_(
            coluna.is_(None),
            func.trim(coluna) == "",
            func.trim(coluna) == "-"
        )
    ).scalar() or 0


@app.get("/api/projetos/qualidade")
def obter_qualidade_dados(db: Session = Depends(get_db)):
    metadado = db.query(models.MetadadoImportacao).filter(
        models.MetadadoImportacao.id == 1
    ).first()
    total_registros = db.query(func.count(models.ProjetoModel.id)).scalar() or 0

    campos_textuais = [
        ("Título", models.ProjetoModel.titulo),
        ("Resumo", models.ProjetoModel.resumo),
        ("Edital", models.ProjetoModel.edital),
        ("Coordenador", models.ProjetoModel.coordenador),
        ("Área de conhecimento", models.ProjetoModel.area_conhecimento),
        ("Grupo de pesquisa", models.ProjetoModel.grupo_pesquisa),
        ("Campus", models.ProjetoModel.campus),
        ("Período de execução", models.ProjetoModel.periodo_execucao),
        ("Situação atual", models.ProjetoModel.situacao_atual),
    ]
    campos_sem_preenchimento = [
        {
            "campo": nome,
            "registros": contar_valores_textuais_sem_preenchimento(db, coluna)
        }
        for nome, coluna in campos_textuais
    ]
    campos_sem_preenchimento.insert(3, {
        "campo": "Ano do edital",
        "registros": db.query(func.count(models.ProjetoModel.id)).filter(
            or_(
                models.ProjetoModel.ano_edital.is_(None),
                models.ProjetoModel.ano_edital == 0
            )
        ).scalar() or 0
    })

    return {
        "ultima_atualizacao": metadado.ultima_atualizacao if metadado else None,
        "registros_importados": metadado.registros_importados if metadado else None,
        "total_registros": total_registros,
        "campos_sem_preenchimento": campos_sem_preenchimento
    }


def resumir_comparacao_projetos(query, valor: str):
    total_projetos = query.count()
    distribuicao = query.with_entities(
        models.ProjetoModel.situacao_atual,
        func.count(models.ProjetoModel.id)
    ).group_by(models.ProjetoModel.situacao_atual).all()

    return {
        "valor": valor,
        "total_projetos": total_projetos,
        "distribuicao_por_situacao": {
            str(situacao) if situacao is not None else "Sem situação": quantidade
            for situacao, quantidade in distribuicao
        }
    }


@app.get("/api/projetos/comparar")
def comparar_projetos(
    dimensao: Literal["ano", "campus"] = Query(...),
    valor_a: str = Query(..., min_length=1, max_length=100),
    valor_b: str = Query(..., min_length=1, max_length=100),
    db: Session = Depends(get_db)
):
    valor_a = valor_a.strip()
    valor_b = valor_b.strip()
    if not valor_a or not valor_b:
        raise HTTPException(status_code=422, detail="Informe os dois valores para comparação.")
    if valor_a.casefold() == valor_b.casefold():
        raise HTTPException(status_code=422, detail="Escolha dois valores diferentes.")

    if dimensao == "ano":
        try:
            ano_a = int(valor_a)
            ano_b = int(valor_b)
        except ValueError:
            raise HTTPException(status_code=422, detail="Os valores de ano devem ser numéricos.")

        query_a = db.query(models.ProjetoModel).filter(models.ProjetoModel.ano_edital == ano_a)
        query_b = db.query(models.ProjetoModel).filter(models.ProjetoModel.ano_edital == ano_b)
    else:
        query_a = construir_query_projetos(db, campus=valor_a)
        query_b = construir_query_projetos(db, campus=valor_b)

    return {
        "dimensao": dimensao,
        "comparacoes": [
            resumir_comparacao_projetos(query_a, valor_a),
            resumir_comparacao_projetos(query_b, valor_b)
        ]
    }


# 5.1 Rota para indicadores e Business Intelligence (DEVE VIR ANTES da rota de ID)
@app.get("/api/projetos/indicadores")
def obter_indicadores(campus: Optional[str] = Query(None), db: Session = Depends(get_db)):
    # Query base que receberá o filtro, se houver
    query_base = db.query(models.ProjetoModel)

    if campus:
        MAPEAMENTO_CAMPUS = {
            "macapa": "MCP", "mcp": "MCP", "laranjal": "LRJ", "jari": "LRJ", "lrj": "LRJ",
            "porto": "PTG", "grande": "PTG", "ptg": "PTG", "santana": "STN", "stn": "STN",
            "oiapoque": "OPQ", "opq": "OPQ", "reitoria": "RE", "re": "RE",
            "pedra": "PBA", "branca": "PBA", "amapari": "PBA", "pba": "PBA"
        }
        if "(" in campus and ")" in campus:
            sigla = campus.split("(")[-1].replace(")", "").strip()
            query_base = query_base.filter(models.ProjetoModel.campus.ilike(f"%{sigla}%"))
        else:
            termo = campus.lower().strip()
            sigla_encontrada = MAPEAMENTO_CAMPUS.get(termo)
            if sigla_encontrada:
                query_base = query_base.filter(
                    (models.ProjetoModel.campus.ilike(f"%{campus}%")) |
                    (models.ProjetoModel.campus.ilike(f"%{sigla_encontrada}%"))
                )
            else:
                query_base = query_base.filter(models.ProjetoModel.campus.ilike(f"%{campus}%"))

    # Métricas filtradas dinamicamente
    total_geral = query_base.count()

    # O Mapa SEMPRE precisa da distribuição global para não apagar os outros campi
    por_campus = db.query(models.ProjetoModel.campus, func.count(models.ProjetoModel.id))\
        .group_by(models.ProjetoModel.campus).all()

    # As demais métricas respeitam o filtro (query_base.with_entities substitui o SELECT mantendo o WHERE)
    por_situacao = query_base.with_entities(models.ProjetoModel.situacao_atual, func.count(models.ProjetoModel.id))\
        .group_by(models.ProjetoModel.situacao_atual).all()

    por_ano = query_base.with_entities(models.ProjetoModel.ano_edital, func.count(models.ProjetoModel.id))\
        .group_by(models.ProjetoModel.ano_edital).order_by(models.ProjetoModel.ano_edital).all()

    por_grupo = query_base.with_entities(models.ProjetoModel.grupo_pesquisa, func.count(models.ProjetoModel.id))\
        .filter(models.ProjetoModel.grupo_pesquisa != "-", models.ProjetoModel.grupo_pesquisa != None)\
        .group_by(models.ProjetoModel.grupo_pesquisa).order_by(func.count(models.ProjetoModel.id).desc()).limit(10).all()

    por_area = query_base.with_entities(models.ProjetoModel.area_conhecimento, func.count(models.ProjetoModel.id))\
        .filter(models.ProjetoModel.area_conhecimento != "-", models.ProjetoModel.area_conhecimento != None)\
        .group_by(models.ProjetoModel.area_conhecimento).order_by(func.count(models.ProjetoModel.id).desc()).limit(100).all()

    return {
        "metrica_geral": {"total_projetos": total_geral},
        "distribuicao_por_campus": {str(k): v for k, v in por_campus},
        "distribuicao_por_situacao": {str(k): v for k, v in por_situacao},
        "distribuicao_por_ano": {str(k): v for k, v in por_ano},
        "distribuicao_por_grupo": {str(k): v for k, v in por_grupo},
        "distribuicao_por_area": {str(k): v for k, v in por_area}
    }

# 5.2 Buscar os detalhes completos de um projeto específico por ID (Fica abaixo)
@app.get("/api/projetos/{projeto_id}")
def obter_detalhes_projeto(projeto_id: int, db: Session = Depends(get_db)):
    projeto = db.query(models.ProjetoModel).filter(models.ProjetoModel.id == projeto_id).first()

    if not projeto:
        raise HTTPException(status_code=404, detail="Projeto não encontrado.")

    return {
        "status": "sucesso",
        "dados": projeto
    }