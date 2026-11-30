require("dotenv").config();

const app = require('./app');
const port = Number(process.env.PORT) || 3001;
const { testarConexao } = require('./config/database');

async function iniciarServidor() {
    try {
        await testarConexao(); // conecta ao MySQL

        app.listen(port, () => {
            console.log(`🚀Servidor REST rodando em ${port}`);
        });
    } catch (erro) {
        console.error("Erro ao iniciar o servidor:", erro.message);
        process.exitCode = 1;
    }
}

iniciarServidor(); // carrega a função

