import re
import pandas as pd
from datetime import datetime, timezone
from openpyxl.utils.escape import unescape
from database import Sessionlocal, engine
import models


def normalizar_resumo(valor):
    if pd.isna(valor):
        return "-"

    texto = unescape(str(valor))
    texto = texto.replace("\r\n", "\n").replace("\r", "\n")
    texto = re.sub(r"[ \t]*\n[ \t]*", "\n", texto)
    texto = re.sub(r"\n{3,}", "\n\n", texto)
    return texto.strip()


def importar_planilha(caminho_arquivo=None):
    # Caminho do arquivo da planilha institucional consolidada
    if caminho_arquivo is None:
        caminho_arquivo = r"C:\Users\teksu\Documents\Banco de Dados PROPPI\todos_os_projetos.xlsx"
    print(f"Lendo a planilha {caminho_arquivo}...")

    # Leitura da primeira aba da planilha utilizando o Pandas
    with pd.ExcelFile(caminho_arquivo) as xls:
        df = pd.read_excel(xls, sheet_name=xls.sheet_names[0])
    if len(df.columns) < 11:
        raise ValueError("A planilha precisa conter pelo menos 11 colunas no formato esperado.")
    if df.empty:
        raise ValueError("A planilha não contém projetos para importar.")

    # Substitui células vazias ou nulas (NaN) por um traço ("-") para padronizar
    df = df.fillna("-")

    projetos = []
    for _, linha in df.iterrows():
        ano_val = linha.iloc[4]
        ano_int = int(ano_val) if str(ano_val).isdigit() else 0

        projetos.append(models.ProjetoModel(
            titulo=str(linha.iloc[1]),
            resumo=normalizar_resumo(linha.iloc[2]),
            edital=str(linha.iloc[3]),
            ano_edital=ano_int,
            coordenador=str(linha.iloc[5]),
            area_conhecimento=str(linha.iloc[6]),
            grupo_pesquisa=str(linha.iloc[7]),
            campus=str(linha.iloc[8]),
            periodo_execucao=str(linha.iloc[9]),
            situacao_atual=str(linha.iloc[10])
        ))

    models.Base.metadata.create_all(bind=engine)
    db = Sessionlocal()
    print(f"Iniciando a importação de {len(df)} registros para o banco de dados")

    try:
        db.query(models.ProjetoModel).delete(synchronize_session=False)
        db.add_all(projetos)

        metadado = db.query(models.MetadadoImportacao).filter(
            models.MetadadoImportacao.id == 1
        ).first()
        if metadado is None:
            metadado = models.MetadadoImportacao(id=1)
            db.add(metadado)
        metadado.ultima_atualizacao = datetime.now(timezone.utc).isoformat(timespec="seconds")
        metadado.registros_importados = len(projetos)

        db.commit()
        print(f"Importação concluída: {len(projetos)} projetos salvos.")

    except Exception as e:
        db.rollback()
        print(f"Erro durante a importação; a base anterior foi preservada: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    importar_planilha()