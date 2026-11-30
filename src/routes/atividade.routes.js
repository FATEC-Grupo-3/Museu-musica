
const express = require('express');
const atividadeController = require('../controllers/atividade.controller');
const { validarAtividade } = require('../validators/atividade.validator');
const validarResultado = require('../middleware/validarResultado');
const autorizarCargo = require('../middleware/autorizarCargo');

const router = express.Router();

// Administrador e Funcionário
router.get('/', atividadeController.listar);
router.get('/:id', atividadeController.buscarPorId);
router.post('/', validarAtividade, validarResultado, atividadeController.criar);

// Somente Administrador
router.put(
    '/:id',
    autorizarCargo('Administrador'),
    validarAtividade,
    validarResultado,
    atividadeController.atualizar
);

router.delete(
    '/:id',
    autorizarCargo('Administrador'),
    atividadeController.excluir
);

module.exports = router;
