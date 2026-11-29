-- ============================================================
-- E4 — CONSULTAS E RELATORIOS (PI II - Sistema de Acervos)
-- ============================================================

-- 1. Historico completo de saidas/retornos de um item
--    (rastrear a vida do item no museu)
SELECT
    ITEM_ACERVO.id_item,
    ITEM_ACERVO.titulo AS item,
    ATIVIDADE.titulo   AS atividade,
    DESTINO.nome_local AS destino,
    ATIVIDADE.data_inicio AS data_saida,
    ATIVIDADE_ITEM.laudo_saida,
    ATIVIDADE.data_fim_real AS data_retorno,
    ATIVIDADE_ITEM.laudo_retorno
FROM ITEM_ACERVO
JOIN ATIVIDADE_ITEM ON ATIVIDADE_ITEM.id_item = ITEM_ACERVO.id_item
JOIN ATIVIDADE      ON ATIVIDADE.id_atividade = ATIVIDADE_ITEM.id_atividade
JOIN DESTINO        ON DESTINO.id_destino = ATIVIDADE.id_destino
WHERE ITEM_ACERVO.id_item = ?  -- <-- id do item
ORDER BY ATIVIDADE.data_inicio;

-- 2. Itens que estão FORA do museu agora
--    (acervo disponível = sem exposição ativa)
SELECT
    ITEM_ACERVO.id_item,
    ITEM_ACERVO.titulo AS item,
    CATEGORIA.nome,
    ATIVIDADE.titulo AS atividade_atual,
    DESTINO.nome_local AS onde_esta,
    ATIVIDADE.data_fim_prevista AS retorno_previsto
FROM ITEM_ACERVO
JOIN ATIVIDADE_ITEM ON ATIVIDADE_ITEM.id_item = ITEM_ACERVO.id_item
JOIN ATIVIDADE      ON ATIVIDADE.id_atividade = ATIVIDADE_ITEM.id_atividade
JOIN DESTINO        ON DESTINO.id_destino = ATIVIDADE.id_destino
JOIN CATEGORIA      ON CATEGORIA.id_categoria = ITEM_ACERVO.id_categoria
WHERE ATIVIDADE.data_fim_real IS NULL
  AND ATIVIDADE.status = 'Em andamento';

-- 3. Exposições ATRASADAS (previsão de retorno vencida sem retorno real)
SELECT
    ATIVIDADE.id_atividade,
    ATIVIDADE.titulo AS exposicao,
    DESTINO.nome_local AS destino,
    ATIVIDADE.data_fim_prevista AS deveria_ter_retornado,
    DATEDIFF(CURDATE(), ATIVIDADE.data_fim_prevista) AS dias_atraso
FROM ATIVIDADE
JOIN DESTINO ON DESTINO.id_destino = ATIVIDADE.id_destino
WHERE ATIVIDADE.data_fim_prevista < CURDATE()
  AND ATIVIDADE.data_fim_real IS NULL
ORDER BY ATIVIDADE.data_fim_prevista;

-- 4. Comparação de laudos saída x retorno (danos na exposição)
SELECT
    ITEM_ACERVO.titulo AS item,
    ATIVIDADE.titulo AS exposicao,
    ATIVIDADE_ITEM.laudo_saida,
    ATIVIDADE_ITEM.laudo_retorno,
    (ATIVIDADE_ITEM.laudo_saida <> ATIVIDADE_ITEM.laudo_retorno) AS houve_dano
FROM ATIVIDADE_ITEM
JOIN ITEM_ACERVO ON ITEM_ACERVO.id_item = ATIVIDADE_ITEM.id_item
JOIN ATIVIDADE   ON ATIVIDADE.id_atividade = ATIVIDADE_ITEM.id_atividade
WHERE ATIVIDADE_ITEM.laudo_retorno IS NOT NULL;
