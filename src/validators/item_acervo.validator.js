const { body } = require("express-validator");

// Validador alinhado ao DDL real de ITEM_ACERVO
// (titulo, id_categoria, descricao, origem, data_aquisicao, estado_conservacao)

const validarItemAcervo = [
  body("titulo")
    .exists({ checkFalsy: true })
    .withMessage("O título do item é obrigatório")
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage("O título deve ter entre 2 e 150 caracteres"),

  body("id_categoria")
    .exists({ checkFalsy: true })
    .withMessage("A categoria do item é obrigatória")
    .bail()
    .isInt({ min: 1 })
    .withMessage("Informe uma categoria válida")
    .toInt(),

  body("descricao")
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage("A descrição deve ter no máximo 5000 caracteres"),

  body("origem")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("A origem deve ter no máximo 100 caracteres"),

  body("data_aquisicao")
    .optional()
    .isDate({ format: "YYYY-MM-DD" })
    .withMessage("Informe uma data de aquisição válida (AAAA-MM-DD)")
    .custom((v) => {
      if (new Date(v) > new Date()) throw new Error("A data de aquisição não pode ser futura");
      return true;
    }),

  body("estado_conservacao")
    .optional()
    .trim()
    .isIn(["Excelente", "Bom", "Regular", "Ruim", "Precisa de restauração"])
    .withMessage("Estado de conservação inválido"),
];

module.exports = { validarItemAcervo };
