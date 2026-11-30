const { body, param } = require("express-validator");

const validarAtividadeItem = [
    body("id_atividade")
        .exists({ checkFalsy: true })
        .withMessage("A atividade é obrigatória")
        .bail()
        .isInt({ min: 1 })
        .withMessage("O ID da atividade deve ser um número inteiro positivo")
        .toInt(),

    body("id_item")
        .exists({ checkFalsy: true })
        .withMessage("O item do acervo é obrigatório")
        .bail()
        .isInt({ min: 1 })
        .withMessage("O ID do item deve ser um número inteiro positivo")
        .toInt(),

    body("laudo_saida")
        .optional({ nullable: true })
        .isString()
        .withMessage("O laudo de saída deve ser um texto"),

    body("laudo_retorno")
        .optional({ nullable: true })
        .isString()
        .withMessage("O laudo de retorno deve ser um texto")
];

const validarIdsAtividadeItem = [
    param("id_atividade")
        .isInt({ min: 1 })
        .withMessage("O ID da atividade deve ser válido")
        .toInt(),

    param("id_item")
        .isInt({ min: 1 })
        .withMessage("O ID do item deve ser válido")
        .toInt()
];

module.exports = {
    validarAtividadeItem,
    validarIdsAtividadeItem
};