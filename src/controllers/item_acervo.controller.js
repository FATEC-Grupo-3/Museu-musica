
const itemAcervoRepository = require("../repositories/item_acervo.repository");

async function listar(req, res, next) {
  try {
    const itens = await itemAcervoRepository.listar();

    return res.json({
      total: itens.length,
      dados: itens,
    });
  } catch (erro) {
    return next(erro);
  }
}

async function buscarPorId(req, res, next) {
  try {
    const id = Number(req.params.id);

    const item = await itemAcervoRepository.buscarPorId(id);

    if (!item) {
      return res.status(404).json({
        erro: "Item do acervo não encontrado",
      });
    }

    return res.json(item);
  } catch (erro) {
    return next(erro);
  }
}


async function criar(req, res, next) {
  try {
    const dadosItem = {
      ...req.body,
      id_usuario_cadastro: req.usuario.id_usuario,
    };

    const item = await itemAcervoRepository.criar(dadosItem);

    return res.status(201).json({
      mensagem: "Item do acervo cadastrado com sucesso",
      dados: item,
    });
  } catch (erro) {
    return next(erro);
  }
}


async function remover(req, res, next) {
  try {
    const id = Number(req.params.id);

    const itemRemovido = await itemAcervoRepository.remover(id);

    if (!itemRemovido) {
      return res.status(404).json({
        erro: "Item do acervo não encontrado",
      });
    }

    return res.status(200).json({
      mensagem: "Item do acervo removido com sucesso!",
    });
  } catch (erro) {
    return next(erro);
  }
}

async function atualizar(req, res, next) {
  try {
    const id = Number(req.params.id);

    const item = await itemAcervoRepository.atualizar(id, req.body);

    if (!item) {
      return res.status(404).json({
        erro: "Item do acervo não encontrado para a alteração",
      });
    }

    return res.json({
      mensagem: "Item do acervo atualizado com sucesso",
      dados: item,
    });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = {
  listar,
  buscarPorId,
  criar,
  remover,
  atualizar,
};
