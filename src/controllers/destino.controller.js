
const { pool } = require("../config/database");

const consultaDestino = "SELECT * FROM DESTINO";

function montarDestino(linha) {
    return {
        id_destino: linha.id_destino,
        id_instituicao: linha.id_instituicao,
        nome_local: linha.nome_local,
        endereco: linha.endereco,
        cidade: linha.cidade,
        uf: linha.uf,
        cep: linha.cep
    };
}

async function listar() {
    const [linhas] = await pool.query(consultaDestino);
    return linhas.map(montarDestino);
}

async function buscarPorId(id) {
    const [linhas] = await pool.query(
        `${consultaDestino} WHERE id_destino = ?`,
        [id]
    );

    if (linhas.length === 0) {
        return null;
    }

    return montarDestino(linhas[0]);
}

async function criar(dadosDestino) {
    const destino = {
        id_instituicao: dadosDestino.id_instituicao,
        nome_local: dadosDestino.nome_local,
        endereco: dadosDestino.endereco ?? null,
        cidade: dadosDestino.cidade ?? null,
        uf: dadosDestino.uf ?? null,
        cep: dadosDestino.cep ?? null
    };

    const sql = "INSERT INTO DESTINO SET ?";

    const [resultado] = await pool.query(sql, [destino]);

    return buscarPorId(resultado.insertId);
}

async function atualizar(id, dadosDestino) {
    const destinoAtual = await buscarPorId(id);

    if (!destinoAtual) {
        return null;
    }

    const destino = {
        id_instituicao: dadosDestino.id_instituicao ?? destinoAtual.id_instituicao,
        nome_local: dadosDestino.nome_local ?? destinoAtual.nome_local,
        endereco: dadosDestino.endereco ?? destinoAtual.endereco,
        cidade: dadosDestino.cidade ?? destinoAtual.cidade,
        uf: dadosDestino.uf ?? destinoAtual.uf,
        cep: dadosDestino.cep ?? destinoAtual.cep
    };

    const sql = `
        UPDATE DESTINO
        SET id_instituicao = ?,
            nome_local = ?,
            endereco = ?,
            cidade = ?,
            uf = ?,
            cep = ?
        WHERE id_destino = ?
    `;

    await pool.execute(sql, [
        destino.id_instituicao,
        destino.nome_local,
        destino.endereco,
        destino.cidade,
        destino.uf,
        destino.cep,
        id
    ]);

    return buscarPorId(id);
}

async function remover(id) {
    const [resultado] = await pool.execute(
        "DELETE FROM DESTINO WHERE id_destino = ?",
        [id]
    );

    return resultado.affectedRows > 0;
}

module.exports = {
    listar,
    buscarPorId,
    criar,
    atualizar,
    remover,
};
