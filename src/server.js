const path = require('path');
const express = require('express');
require('dotenv').config({ quiet: true });
const { connect, disconnect } = require('./db');
const funcionarios = require('./routes/funcionarios');

const app = express();
const raiz = path.join(__dirname, '..');

app.use(express.json({ limit: '32kb' }));
app.get('/favicon.ico', function (req, res) {
  res.type('image/svg+xml');
  res.sendFile(path.join(raiz, 'public/favicon.svg'));
});
app.use('/api/funcionarios', funcionarios);
app.use('/vendor/jquery', express.static(path.join(raiz, 'node_modules/jquery/dist')));
app.use('/vendor/bootstrap', express.static(path.join(raiz, 'node_modules/bootstrap/dist')));
app.use('/vendor/moment', express.static(path.join(raiz, 'node_modules/moment/min')));
app.use('/vendor/familjen-grotesk', express.static(path.join(raiz, 'node_modules/@fontsource/familjen-grotesk')));
app.use('/vendor/ibm-plex-mono', express.static(path.join(raiz, 'node_modules/@fontsource/ibm-plex-mono')));
app.use(express.static(path.join(raiz, 'public')));

app.use(function (error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error && (error.type === 'entity.parse.failed' || error instanceof SyntaxError)) {
    res.status(400).json({
      message: 'Não foi possível salvar o funcionário.',
      errors: ['Os dados enviados são inválidos.']
    });
    return;
  }
  res.status(500).json({ message: 'Não foi possível concluir a operação.' });
});

const porta = Number(process.env.PORT) || 3000;

connect()
  .then(function () {
    const servidor = app.listen(porta, function () {
      console.log('Servidor em http://localhost:' + porta);
    });

    function encerrar() {
      servidor.close(function () {
        disconnect().finally(function () {
          process.exit(0);
        });
      });
    }

    process.on('SIGINT', encerrar);
    process.on('SIGTERM', encerrar);

    servidor.on('error', function (error) {
      console.error('Não foi possível iniciar o servidor.');
      console.error(error.message);
      process.exit(1);
    });
  })
  .catch(function (error) {
    console.error('Falha ao conectar ao MongoDB.');
    console.error(error.message);
    process.exit(1);
  });
