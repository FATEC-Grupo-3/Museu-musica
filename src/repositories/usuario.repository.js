const { pool } = require("../config/database");

// Buscar usuário pelo nome de usuário
async function buscarPorUsername(username) {
  const [resultado] = await pool.execute(
    `SELECT
            id_usuario,
            nome,
            username,
            senha_hash,
            cargo,
            status
         FROM USUARIO
         WHERE username = ?`,
    [username],
  );

  return resultado[0] || null;
}

// Buscar usuário pelo ID
async function buscarPorId(id) {
  const [resultado] = await pool.execute(
    `SELECT
            id_usuario,
            nome,
            username,
            cargo,
            status,
            data_cadastro
         FROM USUARIO
         WHERE id_usuario = ?`,
    [id],
  );

  return resultado[0] || null;
}

// Listar usuários
async function listarTodos() {
  const [resultado] = await pool.execute(
    `SELECT
            id_usuario,
            nome,
            username,
            cargo,
            status,
            data_cadastro
         FROM USUARIO
         ORDER BY nome`,
  );

  return resultado;
}

// Cadastrar usuário
async function criar(usuario) {
  const { nome, username, senha_hash, cargo } = usuario;

  const [resultado] = await pool.execute(
    `INSERT INTO USUARIO
            (nome, username, senha_hash, cargo)
         VALUES (?, ?, ?, ?)`,
    [nome, username, senha_hash, cargo],
  );

  return buscarPorId(resultado.insertId);
}

// Atualizar usuário
async function atualizar(id, usuario) {
  const { nome, username, cargo, status } = usuario;

  const [resultado] = await pool.execute(
    `UPDATE USUARIO
         SET nome = ?,
             username = ?,
             cargo = ?,
             status = ?
         WHERE id_usuario = ?`,
    [nome, username, cargo, status, id],
  );

  if (resultado.affectedRows === 0) {
    return null;
  }

  return buscarPorId(id);
}

// Excluir usuário
async function excluir(id) {
  const [resultado] = await pool.execute(
    `DELETE FROM USUARIO
         WHERE id_usuario = ?`,
    [id],
  );

  return resultado.affectedRows > 0;
}

async function desativar(id) {
    const [resultado] = await pool.execute(
        `UPDATE USUARIO
         SET status = 'Inativo'
         WHERE id_usuario = ?`,
        [id]
    );

    return resultado.affectedRows > 0;
}

module.exports = {
  buscarPorUsername,
  buscarPorId,
  listarTodos,
  criar,
  atualizar,
  excluir,
  desativar
};
