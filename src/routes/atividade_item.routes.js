const express = require("express");
const atividadeItemController = require("../controllers/atividade_item.controller");

const {
    validarAtividadeItem,
    validarIdsAtividadeItem
} = require("../validators/atividade_item.validator");

const validarResultado = require("../middleware/validarResultado");
const autorizarCargo = require("../middleware/autorizarCargo");

const router = express.Router();

// CONSULTAS
router.get("/", atividadeItemController.listar);

// CADASTRO: administrador e funcionário
router.post(
    "/",
    validarAtividadeItem,
    validarResultado,
    atividadeItemController.criar
);

// EDIÇÃO: somente administrador
router.put(
    "/:id_atividade/:id_item",
    autorizarCargo("Administrador"),
    validarIdsAtividadeItem,
    validarResultado,
    atividadeItemController.atualizar
);

// EXCLUSÃO: somente administrador
router.delete(
    "/:id_atividade/:id_item",
    autorizarCargo("Administrador"),
    validarIdsAtividadeItem,
    validarResultado,
    atividadeItemController.remover
);

module.exports = router;