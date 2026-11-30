const express = require('express');
const mongoose = require('mongoose');
const Funcionario = require('../models/funcionario');
const regras = require('../../public/js/regras');

const router = express.Router();

router.use(function (req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
});

function comparar(a, b) {
  if (a.dataAdmissao < b.dataAdmissao) {
    return -1;
  }
  if (a.dataAdmissao > b.dataAdmissao) {
    return 1;
  }
  return a.nome.localeCompare(b.nome, 'pt', { sensitivity: 'base' });
}

function apresentar(doc) {
  return {
    id: String(doc._id),
    nome: doc.nome,
    dataAdmissao: doc.dataAdmissao,
    dataDemissao: doc.dataDemissao || null,
    horaInicio: doc.horaInicio,
    horaFim: doc.horaFim,
    periodicidade: doc.periodicidade
  };
}

function recusar(res, resultado) {
  res.status(400).json({
    message: 'Não foi possível salvar o funcionário.',
    errors: resultado.errors,
    fields: resultado.fields
  });
}

router.get('/', async function (req, res, next) {
  try {
    const funcionarios = await Funcionario.find().lean();
    funcionarios.sort(comparar);
    res.json(funcionarios.map(apresentar));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async function (req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(404).json({ message: 'Funcionário não encontrado.' });
      return;
    }
    const funcionario = await Funcionario.findById(req.params.id).lean();
    if (!funcionario) {
      res.status(404).json({ message: 'Funcionário não encontrado.' });
      return;
    }
    res.json(apresentar(funcionario));
  } catch (error) {
    next(error);
  }
});

router.post('/', async function (req, res, next) {
  try {
    const resultado = regras.validate(req.body);
    if (!resultado.ok) {
      recusar(res, resultado);
      return;
    }
    const criado = await Funcionario.create(resultado.value);
    res.status(201).json(apresentar(criado.toObject()));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async function (req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(404).json({ message: 'Funcionário não encontrado.' });
      return;
    }
    const resultado = regras.validate(req.body);
    if (!resultado.ok) {
      recusar(res, resultado);
      return;
    }
    const atualizado = await Funcionario.findByIdAndUpdate(req.params.id, resultado.value, {
      new: true,
      runValidators: true
    }).lean();
    if (!atualizado) {
      res.status(404).json({ message: 'Funcionário não encontrado.' });
      return;
    }
    res.json(apresentar(atualizado));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async function (req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(404).json({ message: 'Funcionário não encontrado.' });
      return;
    }
    const removido = await Funcionario.findByIdAndDelete(req.params.id).lean();
    if (!removido) {
      res.status(404).json({ message: 'Funcionário não encontrado.' });
      return;
    }
    res.json({ message: 'Funcionário excluído.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
