
require("dotenv").config();

const express = require("express");
const path = require("path");

// Rotas
const itemAcervoRoutes = require("./routes/item_acervo.routes");
const responsavelRoutes = require("./routes/responsavel.routes");
const categoriaRoutes = require("./routes/categoria.routes");
const instituicaoRoutes = require("./routes/instituicao.routes");
const contatoInstituicaoRoutes = require("./routes/contato_instituicao.routes");
const atividadeRoutes = require("./routes/atividade.routes");
const atividadeItemRoutes = require("./routes/atividade_item.routes");
const itemLocalizacaoRoutes = require("./routes/item_localizacao.routes");
const destinoRoutes = require("./routes/destino.routes");
const authRoutes = require("./routes/auth.routes");
const { autenticarJwt } = require("./middleware/autenticacaoJwt");
const app = express();

// Configurações
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// Rota principal
app.get("/api", (req, res) => {
    res.json({
        mensagem: "API REST Museu da Música de Itu",
        versao: "1.0.0"
    });
});

// Rotas
// Rota de autenticação (permanece pública para permitir login)
app.use("/api/auth", authRoutes);

// Rotas protegidas
app.use("/api/itens-acervo", autenticarJwt, itemAcervoRoutes);
app.use("/api/responsaveis", autenticarJwt, responsavelRoutes);
app.use("/api/categorias", autenticarJwt, categoriaRoutes);
app.use("/api/instituicoes", autenticarJwt, instituicaoRoutes);
app.use("/api/contatos-instituicao", autenticarJwt, contatoInstituicaoRoutes);
app.use("/api/atividades", autenticarJwt, atividadeRoutes);
app.use("/api/atividades-item", autenticarJwt, atividadeItemRoutes);
app.use("/api/itens-localizacao", autenticarJwt, itemLocalizacaoRoutes);
app.use("/api/destinos", autenticarJwt, destinoRoutes);

// Rota não encontrada
app.use((req, res) => {
    res.status(404).json({
        erro: "Rota não encontrada"
    });
});

// Tratamento de erros
app.use((erro, req, res, next) => {
    console.error("Erro na API:", erro);

    if (res.headersSent) {
        return next(erro);
    }

    res.status(500).json({
        erro: "Erro interno do servidor"
    });
});

module.exports = app;
