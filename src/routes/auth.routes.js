
const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");

const {
    validarLogin,
    validarCadastro,
    validarUsuario,
    validarId
} = require("../validators/usuario.validator");

const validarRequisicao = require("../middleware/validarRequisicao");
const { autenticarJwt } = require("../middleware/autenticacaoJwt");
const autorizarCargo = require("../middleware/autorizarCargo");

// ==========================================
// LOGIN - ROTA PÚBLICA
// ==========================================

router.post(
    "/login",
    validarLogin,
    validarRequisicao,
    authController.login
);

// ==========================================
// GERENCIAMENTO DE USUÁRIOS
// SOMENTE ADMINISTRADOR
// ==========================================

router.use(autenticarJwt);
router.use(autorizarCargo("Administrador"));

// Cadastrar usuário
router.post(
    "/usuarios",
    validarCadastro,
    validarRequisicao,
    authController.criar
);

// Listar usuários
router.get(
    "/usuarios",
    authController.listar
);

// Buscar usuário por ID
router.get(
    "/usuarios/:id",
    validarId,
    validarRequisicao,
    authController.buscarPorId
);

// Atualizar usuário
router.put(
    "/usuarios/:id",
    validarId,
    validarUsuario,
    validarRequisicao,
    authController.atualizar
);

// Desativar usuário
router.patch(
    "/usuarios/:id/desativar",
    validarId,
    validarRequisicao,
    authController.desativar
);

module.exports = router;
