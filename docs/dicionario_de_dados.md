# Dicionário de Dados — PI II Sistema de Acervos

| Tabela | Campo | Tipo | Descrição |
|---|---|---|---|
| MUSEU | id_museu | INT PK | Identificador do museu |
| MUSEU | nome | VARCHAR(100) | Nome do museu |
| SALA | id_sala | INT PK | Identificador da sala |
| SALA | id_museu | INT FK | Museu da sala |
| USUARIO | id_usuario | INT PK | Operador do sistema |
| USUARIO | perfil | VARCHAR(20) | papel (operador/admin) |
| INSTITUICAO | id_instituicao | INT PK | Instituição receptora |
| INSTITUICAO | cnpj | CHAR(14) UNIQUE | CNPJ da instituição |
| CONTATO_INSTITUICAO | id_contato | INT PK | Contato da instituição |
| DESTINO | id_destino | INT PK | Local da exposição |
| DESTINO | nome_local | VARCHAR(100) | Nome do local |
| DESTINO | id_instituicao | INT FK | Instituição do destino |
| RESPONSAVEL | id_responsavel | INT PK | Responsável pelo destino |
| CATEGORIA | id_categoria | INT PK | Categoria do acervo |
| ITEM_ACERVO | id_item | INT PK | Item do acervo |
| ITEM_ACERVO | titulo | VARCHAR(150) | Nome do item |
| ITEM_ACERVO | estado_conservacao | VARCHAR(50) | Estado atual |
| ITEM_LOCALIZACAO | id_localizacao | INT PK | Localização física |
| ATIVIDADE | id_atividade | INT PK | Exposição/movimentação |
| ATIVIDADE | data_inicio | DATE | Saída |
| ATIVIDADE | data_fim_real | DATE | Retorno real |
| ATIVIDADE_ITEM | (id_atividade, id_item) | PK composta | Vinculação + laudos |
