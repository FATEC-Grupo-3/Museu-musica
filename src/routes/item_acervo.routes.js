
const express = require("express");
const itemAcervoController = require("../controllers/item_acervo.controller");
const { validarItemAcervo } = require("../validators/item_acervo.validator");
const validarResultado = require("../middleware/validarResultado");
const autorizarCargo = require("../middleware/autorizarCargo");

const router = express.Router();

// CONSULTAS: administrador e funcionário
router.get("/", itemAcervoController.listar);
router.get("/:id", itemAcervoController.buscarPorId);

// CADASTRO: somente administrador
router.post(
    "/",
    autorizarCargo("Administrador"),
    validarItemAcervo,
    validarResultado,
    itemAcervoController.criar
);

// EDIÇÃO: somente administrador
router.put(
    "/:id",
    autorizarCargo("Administrador"),
    validarItemAcervo,
    validarResultado,
    itemAcervoController.atualizar
);

// EXCLUSÃO: somente administrador
router.delete(
    "/:id",
    autorizarCargo("Administrador"),
    itemAcervoController.remover
);

module.exports = router;
