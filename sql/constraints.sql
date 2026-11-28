-- ============================================================
-- E5 — REGRAS DE NEGOCIO E INTEGRIDADE
-- ============================================================

-- CHECKs (MySQL 8 suporta CHECK nativo):
ALTER TABLE ATIVIDADE
  ADD CONSTRAINT chk_datas_atividade
  CHECK (data_fim_prevista IS NULL OR data_fim_prevista >= data_inicio),
  ADD CONSTRAINT chk_datas_reais
  CHECK (data_fim_real IS NULL OR data_fim_real >= data_inicio);

ALTER TABLE ITEM_ACERVO
  ADD CONSTRAINT chk_aquisicao_nao_futura
  CHECK (data_aquisicao IS NULL OR data_aquisicao <= '2030-12-31');

ALTER TABLE ITEM_LOCALIZACAO
  ADD CONSTRAINT chk_localizacao_datas
  CHECK (data_fim IS NULL OR data_fim >= data_inicio);

-- FKs com ON DELETE adequado (restaurar/eliminar órfãos):
ALTER TABLE ATIVIDADE_ITEM
  ADD CONSTRAINT fk_atvitem_item FOREIGN KEY (id_item)
  REFERENCES ITEM_ACERVO(id_item) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE ITEM_LOCALIZACAO
  ADD CONSTRAINT fk_localizacao_sala FOREIGN KEY (id_sala)
  REFERENCES SALA(id_sala) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE ATIVIDADE
  ADD CONSTRAINT fk_atividade_museu FOREIGN KEY (id_museu)
  REFERENCES MUSEU(id_museu) ON DELETE RESTRICT ON UPDATE CASCADE;
