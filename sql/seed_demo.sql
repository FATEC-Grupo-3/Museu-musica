-- Seed da demo (dados de teste do museu)
INSERT INTO MUSEU (nome, cnpj, endereco, cidade)
VALUES ('Museu da Musica', '12345678000100', 'Praca central, 1', 'Itu');
-- Senha em hash bcrypt (o auth.controller usa bcrypt.compare - SHA2 nao bate)
INSERT INTO USUARIO (username, nome, email, senha_hash, cargo, perfil)
VALUES ('curador', 'Curador Demo', 'curador@museu.br', '$2b$10$dCVKvNuXtkUiDc6pyc9V5eLSnu/bx9.HnHlXzqdFcX/malAkRs17a', 'Operador', 'admin');
INSERT INTO CATEGORIA (nome, descricao) VALUES
('Instrumentos de Corda', 'Violoes, violas e cavaquinhos'),
('Instrumentos de Percussao', 'Tambores e atabaques'),
('Partituras', 'Documentacao musical historica');
INSERT INTO INSTITUICAO (nome, cnpj, area_atuacao, telefone, email)
VALUES ('Casa da Cultura de Itu', '12345678000199', 'Cultura', '11999990000', 'contato@casadacultura.br');
INSERT INTO CONTATO_INSTITUICAO (id_instituicao, nome, telefone, email, cargo)
VALUES (1, 'Maria da Cultura', '11999998888', 'maria@casadacultura.br', 'Coordenadora');
INSERT INTO DESTINO (id_instituicao, nome_local, endereco, cidade, uf)
VALUES (1, 'Casa da Cultura - Sala Principal', 'Rua XV de Novembro, 100', 'Itu', 'SP');
-- RESPONSAVEL referencia o USUARIO criado acima (id 1) - a tabela tem (id_responsavel, id_usuario, cargo)
INSERT INTO RESPONSAVEL (id_usuario, cargo) VALUES (1, 'Coordenadora da Casa da Cultura');
INSERT INTO ITEM_ACERVO (id_categoria, titulo, descricao, origem, data_aquisicao, estado_conservacao)
VALUES (1, 'Violao de 1930', 'Violao historico doada ao museu', 'Doacao familia Almeida', '1995-06-10', 'Bom'),
       (1, 'Viola Caipira Antiga', 'Viola de 10 cordas', 'Doacao coletiva', '2001-03-15', 'Regular'),
       (2, 'Atabaque Traditional', 'Atabaque de madeira', 'Aquisicao', '2005-08-20', 'Bom'),
       (3, 'Partitura do Himno de Itu', 'Manuscrito do seculo XIX', 'Acervo original', '1980-01-01', 'Ruim');
INSERT INTO ATIVIDADE (id_museu, id_destino, titulo, descricao, tipo_atividade, data_inicio, data_fim_prevista, status)
VALUES (1, 1, 'Exposicao Itinerante - Instrumentos', 'Exposicao no casarao historico', 'Exposicao', '2026-12-01', '2027-01-15', 'Planejada');
INSERT INTO ATIVIDADE_ITEM (id_atividade, id_item, laudo_saida)
VALUES (1, 1, 'Item em bom estado, sem danos na saida'),
       (1, 4, 'Partitura fragil, manuseio cuidadoso');
