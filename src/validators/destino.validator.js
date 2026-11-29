const { body, param } = require("express-validator");

// Validador alinhado ao DDL real de DESTINO
// (nome_local, id_instituicao, cidade, endereco)

const validarDestino = [
  body("nome_local")
    .exists({ checkFalsy: true })
    .withMessage("O nome do destino é obrigatório!")
    .bail()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("O nome deve ter entre 3 e 100 caracteres"),

  body("id_instituicao")
    .exists({ checkFalsy: true })
    .withMessage("A instituição do destino é obrigatória")
    .bail()
    .isInt({ min: 1 })
    .withMessage("Informe uma instituição válida")
    .toInt(),

  body("cidade")
    .exists({ checkFalsy: true })
    .withMessage("A cidade do destino é obrigatória")
    .bail()
    .trim(),

  body("endereco")
    .optional()
    .trim(),
];

const validarIdDestino = [
  param("id")
    .exists({ checkFalsy: true })
    .withMessage("O ID do destino é obrigatório!")
    .bail()
    .isInt({ min: 1 })
    .toInt(),
];

module.exports = { validarDestino, validarIdDestino };
