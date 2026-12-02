
const { body, param } = require("express-validator");

const cargosPermitidos = [
    "Administrador",
    "Responsável pelo acervo",
    "Funcionário"
];

const validarUsuario = [
    body("nome")
        .trim()
        .notEmpty()
        .withMessage("Nome obrigatório")
        .isLength({ max: 100 })
        .withMessage("Nome deve ter no máximo 100 caracteres"),

    body("username")
        .trim()
        .notEmpty()
        .withMessage("Nome de usuário obrigatório")
        .isLength({ min: 4, max: 50 })
        .withMessage("Nome de usuário deve ter entre 4 e 50 caracteres")
        .matches(/^[a-zA-Z0-9._-]+$/)
        .withMessage("Nome de usuário contém caracteres inválidos"),

    body("senha")
        .optional({ checkFalsy: true })
        .isLength({ min: 8, max: 72 })
        .withMessage("Senha deve ter entre 8 e 72 caracteres"),

    body("cargo")
        .notEmpty()
        .withMessage("Cargo obrigatório")
        .isIn(cargosPermitidos)
        .withMessage("Cargo inválido"),

    body("status")
        .optional()
        .isIn(["Ativo", "Inativo"])
        .withMessage("Status inválido")
];

const validarCadastro = [
    body("nome")
        .trim()
        .notEmpty()
        .withMessage("Nome obrigatório")
        .isLength({ max: 100 })
        .withMessage("Nome deve ter no máximo 100 caracteres"),

    body("username")
        .trim()
        .notEmpty()
        .withMessage("Nome de usuário obrigatório")
        .isLength({ min: 4, max: 50 })
        .withMessage("Nome de usuário deve ter entre 4 e 50 caracteres")
        .matches(/^[a-zA-Z0-9._-]+$/)
        .withMessage("Nome de usuário contém caracteres inválidos"),

    body("senha")
        .notEmpty()
        .withMessage("Senha obrigatória")
        .isLength({ min: 8, max: 72 })
        .withMessage("Senha deve ter entre 8 e 72 caracteres"),

    body("cargo")
        .notEmpty()
        .withMessage("Cargo obrigatório")
        .isIn(cargosPermitidos)
        .withMessage("Cargo inválido")
];

const validarLogin = [
    body("username")
        .trim()
        .notEmpty()
        .withMessage("Nome de usuário obrigatório"),

    body("senha")
        .notEmpty()
        .withMessage("Senha obrigatória")
];

const validarId = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("ID de usuário inválido")
];

module.exports = {
    validarUsuario,
    validarCadastro,
    validarLogin,
    validarId
};
