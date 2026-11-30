
const jwt = require("jsonwebtoken");
const usuarioRepository = require("../repositories/usuario.repository");

async function autenticarJwt(req, res, next) {
    const partesJwt = (req.get("Authorization") || "").split(" ");

    if (
        partesJwt.length !== 2 ||
        partesJwt[0].toLowerCase() !== "bearer" ||
        !partesJwt[1]
    ) {
        return res.status(401).json({
            sucesso: false,
            mensagem: "Informe o token no formato Bearer"
        });
    }

    try {
        const chaveJWT = process.env.JWT_SECRET;

        if (!chaveJWT) {
            throw new Error("JWT_SECRET não configurado no .env");
        }

        const payload = jwt.verify(partesJwt[1], chaveJWT, {
            algorithms: ["HS256"]
        });

        const usuario = await usuarioRepository.buscarPorId(payload.sub);

        if (!usuario || usuario.status !== "Ativo") {
            return res.status(401).json({
                sucesso: false,
                mensagem: "Usuário inexistente ou inativo"
            });
        }

        req.usuario = usuario;

        return next();

    } catch (erro) {
        if (
            erro.name === "JsonWebTokenError" ||
            erro.name === "TokenExpiredError" ||
            erro.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                sucesso: false,
                mensagem: "Token inválido ou expirado"
            });
        }

        return next(erro);
    }
}

module.exports = { autenticarJwt };
