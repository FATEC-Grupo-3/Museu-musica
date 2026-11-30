
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const usuarioRepository = require("../repositories/usuario.repository");

// ==========================================
// LOGIN
// ==========================================

async function login(req, res, next) {
    try {
        const { username, senha } = req.body;

        const usuario = await usuarioRepository.buscarPorUsername(username);

        // Verifica se o usuário existe e está ativo
        if (!usuario || usuario.status !== "Ativo") {
            return res.status(401).json({
                sucesso: false,
                mensagem: "Usuário ou senha inválidos"
            });
        }

        // Compara a senha informada com o hash do banco
        const senhaValida = await bcrypt.compare(
            senha,
            usuario.senha_hash
        );

        if (!senhaValida) {
            return res.status(401).json({
                sucesso: false,
                mensagem: "Usuário ou senha inválidos"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET não configurado no .env");
        }

        // Gera o token JWT
        const token = jwt.sign(
    {
        username: usuario.username,
        cargo: usuario.cargo
    },
    process.env.JWT_SECRET,
    {
        subject: String(usuario.id_usuario),
        expiresIn: process.env.JWT_EXPIRES_IN || "8h",
        algorithm: "HS256"
    }
);

        return res.status(200).json({
            sucesso: true,
            mensagem: "Login realizado com sucesso",
            token,
            usuario: {
                id_usuario: usuario.id_usuario,
                nome: usuario.nome,
                username: usuario.username,
                cargo: usuario.cargo
            }
        });

    } catch (erro) {
        next(erro);
    }
}



// ==========================================
// CADASTRAR USUÁRIO
// ==========================================

async function criar(req, res, next) {
    try {
        const { nome, username, senha, cargo } = req.body;

        // Criptografa a senha
        const senha_hash = await bcrypt.hash(senha, 12);

        const novoUsuario = await usuarioRepository.criar({
            nome,
            username,
            senha_hash,
            cargo
        });

        return res.status(201).json({
            sucesso: true,
            mensagem: "Usuário cadastrado com sucesso",
            usuario: novoUsuario
        });

    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                sucesso: false,
                mensagem: "Este nome de usuário já está cadastrado"
            });
        }

        next(erro);
    }
}

// ==========================================
// LISTAR USUÁRIOS
// ==========================================

async function listar(req, res, next) {
    try {
        const usuarios = await usuarioRepository.listarTodos();

        return res.status(200).json({
            sucesso: true,
            usuarios
        });

    } catch (erro) {
        next(erro);
    }
}

// ==========================================
// BUSCAR USUÁRIO POR ID
// ==========================================

async function buscarPorId(req, res, next) {
    try {
        const { id } = req.params;

        const usuario = await usuarioRepository.buscarPorId(id);

        if (!usuario) {
            return res.status(404).json({
                sucesso: false,
                mensagem: "Usuário não encontrado"
            });
        }

        return res.status(200).json({
            sucesso: true,
            usuario
        });

    } catch (erro) {
        next(erro);
    }
}

// ==========================================
// ATUALIZAR USUÁRIO
// ==========================================

async function atualizar(req, res, next) {
    try {
        const { id } = req.params;
        const { nome, username, cargo, status } = req.body;

        const usuarioAtualizado = await usuarioRepository.atualizar(
            id,
            {
                nome,
                username,
                cargo,
                status
            }
        );

        if (!usuarioAtualizado) {
            return res.status(404).json({
                sucesso: false,
                mensagem: "Usuário não encontrado"
            });
        }

        return res.status(200).json({
            sucesso: true,
            mensagem: "Usuário atualizado com sucesso",
            usuario: usuarioAtualizado
        });

    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                sucesso: false,
                mensagem: "Este nome de usuário já está em uso"
            });
        }

        next(erro);
    }
}

// ==========================================
// DESATIVAR USUÁRIO
// ==========================================

async function desativar(req, res, next) {
    try {
        const { id } = req.params;

        const desativado = await usuarioRepository.desativar(id);

        if (!desativado) {
            return res.status(404).json({
                sucesso: false,
                mensagem: "Usuário não encontrado"
            });
        }

        return res.status(200).json({
            sucesso: true,
            mensagem: "Usuário desativado com sucesso"
        });

    } catch (erro) {
        next(erro);
    }
}

module.exports = {
    login,
    criar,
    listar,
    buscarPorId,
    atualizar,
    desativar
};
