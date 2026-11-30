
const express = require("express");
const router = express.Router();

// Controller
const usuarioController = require("../controllers/usuario.controller");

// Middlewares
const { autenticarJwt } = require("../middleware/autenticacaoJwt");
const autorizarCargo = require("../middleware/autorizarCargo");
const validarRequisicao = require("../middleware/validarRequisicao");

// Validadores
const {
    validarCadastro,
    validarId,
    validarUsuario
} = require("../validators/usuario.validator");

// ==========================================
// AUTENTICAÇÃO OBRIGATÓRIA
// ==========================================

router.use(autenticarJwt);

// ==========================================
// GERENCIAMENTO DE USUÁRIOS
// ==========================================

// POST /api/usuarios
router.post(
    "/",
    autorizarCargo("Administrador"),
    validarCadastro,
    validarRequisicao,
    usuarioController.criar
);

// GET /api/usuarios
router.get(
    "/",
    autorizarCargo("Administrador"),
    usuarioController.listar
);

// GET /api/usuarios/:id
router.get(
    "/:id",
    autorizarCargo("Administrador"),
    validarId,
    validarRequisicao,
    usuarioController.buscarPorId
);

// PUT /api/usuarios/:id
router.put(
    "/:id",
    autorizarCargo("Administrador"),
    validarId,
    validarUsuario,
    validarRequisicao,
    usuarioController.atualizar
);

// PATCH /api/usuarios/:id/desativar
router.patch(
    "/:id/desativar",
    autorizarCargo("Administrador"),
    validarId,
    validarRequisicao,
    usuarioController.desativar
);

module.exports = router;
