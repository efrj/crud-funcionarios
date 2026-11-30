const mongoose = require('mongoose');

function esperar(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

async function connect(tentativas) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/funcionarios';
  const maximo = Number(tentativas) || 10;
  let ultimoErro = null;

  for (let tentativa = 1; tentativa <= maximo; tentativa += 1) {
    try {
      return await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    } catch (error) {
      ultimoErro = error;
      if (tentativa < maximo) {
        await esperar(2000);
      }
    }
  }

  throw ultimoErro;
}

function disconnect() {
  return mongoose.disconnect();
}

module.exports = { connect, disconnect };
