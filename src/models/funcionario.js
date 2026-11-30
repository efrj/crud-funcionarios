const mongoose = require('mongoose');
const { PERIODICIDADES } = require('../../public/js/regras');

const funcionarioSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true },
    dataAdmissao: { type: String, required: true },
    dataDemissao: { type: String, default: null },
    horaInicio: { type: String, required: true },
    horaFim: { type: String, required: true },
    periodicidade: { type: String, required: true, enum: PERIODICIDADES }
  },
  { timestamps: true }
);

funcionarioSchema.index({ dataAdmissao: 1, nome: 1 });

module.exports = mongoose.model('Funcionario', funcionarioSchema);
