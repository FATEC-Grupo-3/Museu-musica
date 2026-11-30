const { body, param } = require("express-validator");

const validarItemAcervo = [
  body("titulo")
    .exists({ checkFalsy: true })
    .withMessage("O título do item é obrigatório")
    .bail()
    .isString()
    .withMessage("O título deve ser um texto")
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage("O título deve ter entre 2 e 150 caracteres"),

  body("ativo")
    .optional()
    .isBoolean()
    .withMessage("O campo ativo deve ser verdadeiro ou falso")
    .toBoolean(),
];

module.exports = { validarItemAcervo };