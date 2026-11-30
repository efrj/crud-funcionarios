(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('moment'));
  } else {
    root.FuncionarioRegras = factory(root.moment);
  }
})(typeof self !== 'undefined' ? self : this, function (moment) {
  'use strict';

  const PERIODICIDADES = ['Mensal', 'Bimestral', 'Trimestral', 'Semestral', 'Anual'];

  function normalizarHora(valor) {
    if (typeof valor !== 'string') {
      return '';
    }
    const texto = valor.trim();
    const encontrado = texto.match(/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
    if (!encontrado) {
      return texto;
    }
    return encontrado[1] + ':' + encontrado[2];
  }

  function dataValida(valor) {
    return moment.utc(valor, 'YYYY-MM-DD', true).isValid();
  }

  function horaValida(valor) {
    return moment.utc(valor, 'HH:mm', true).isValid();
  }

  function situacaoHoras(horaInicio, horaFim) {
    const inicio = normalizarHora(horaInicio);
    const fim = normalizarHora(horaFim);
    if (!inicio || !fim) {
      return { estado: 'incompleta', inicio: inicio, fim: fim, minutos: null };
    }
    if (!horaValida(inicio) || !horaValida(fim)) {
      return { estado: 'invalida', inicio: inicio, fim: fim, minutos: null };
    }
    const momentoInicio = moment.utc(inicio, 'HH:mm', true);
    const momentoFim = moment.utc(fim, 'HH:mm', true);
    if (momentoFim.isBefore(momentoInicio)) {
      return { estado: 'invertida', inicio: inicio, fim: fim, minutos: null };
    }
    return {
      estado: 'ok',
      inicio: inicio,
      fim: fim,
      minutos: momentoFim.diff(momentoInicio, 'minutes')
    };
  }

  function situacaoPeriodo(dataAdmissao, dataDemissao) {
    const admissao = typeof dataAdmissao === 'string' ? dataAdmissao.trim() : '';
    const demissao = typeof dataDemissao === 'string' ? dataDemissao.trim() : '';
    if (!demissao) {
      return { estado: 'sem-demissao', admissao: admissao, demissao: '', dias: null };
    }
    if (!dataValida(admissao) || !dataValida(demissao)) {
      return { estado: 'invalida', admissao: admissao, demissao: demissao, dias: null };
    }
    const inicio = moment.utc(admissao, 'YYYY-MM-DD', true);
    const fim = moment.utc(demissao, 'YYYY-MM-DD', true);
    if (inicio.isAfter(fim, 'day')) {
      return { estado: 'invertida', admissao: admissao, demissao: demissao, dias: null };
    }
    return {
      estado: 'ok',
      admissao: admissao,
      demissao: demissao,
      dias: fim.diff(inicio, 'days') + 1
    };
  }

  function diasTrabalhados(dataAdmissao, dataDemissao) {
    return situacaoPeriodo(dataAdmissao, dataDemissao).dias;
  }

  function minutosTrabalhados(horaInicio, horaFim) {
    return situacaoHoras(horaInicio, horaFim).minutos;
  }

  function descreverHoras(minutos) {
    if (minutos === null || minutos === undefined || Number.isNaN(minutos)) {
      return '';
    }
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    const partes = [];
    if (horas > 0 || resto === 0) {
      partes.push(horas === 1 ? '1 hora' : horas + ' horas');
    }
    if (resto > 0) {
      partes.push(resto === 1 ? '1 minuto' : resto + ' minutos');
    }
    return partes.join(' e ');
  }

  function descreverDias(dias) {
    if (dias === null || dias === undefined) {
      return '';
    }
    return dias === 1 ? '1 dia' : dias + ' dias';
  }

  function formatarData(valor) {
    if (!dataValida(valor)) {
      return '';
    }
    return moment.utc(valor, 'YYYY-MM-DD', true).format('DD/MM/YYYY');
  }

  function validate(body) {
    const errors = [];
    const fields = {};
    const source = body && typeof body === 'object' ? body : {};

    function falha(campo, mensagem) {
      errors.push(mensagem);
      if (!fields[campo]) {
        fields[campo] = mensagem;
      }
    }

    const nome = typeof source.nome === 'string' ? source.nome.replace(/\s+/g, ' ').trim() : '';
    const dataAdmissao = typeof source.dataAdmissao === 'string' ? source.dataAdmissao.trim() : '';
    const dataDemissao = typeof source.dataDemissao === 'string' ? source.dataDemissao.trim() : '';
    const horaInicio = normalizarHora(source.horaInicio);
    const horaFim = normalizarHora(source.horaFim);
    const periodicidade = typeof source.periodicidade === 'string' ? source.periodicidade.trim() : '';
    const horas = situacaoHoras(horaInicio, horaFim);

    if (!nome) {
      falha('nome', 'Informe o nome do funcionário.');
    } else if (/\p{N}/u.test(nome)) {
      falha('nome', 'O nome não pode conter números.');
    }

    if (!dataAdmissao) {
      falha('dataAdmissao', 'Informe a data de admissão.');
    } else if (!dataValida(dataAdmissao)) {
      falha('dataAdmissao', 'A data de admissão é inválida.');
    }

    if (dataDemissao && !dataValida(dataDemissao)) {
      falha('dataDemissao', 'A data de demissão é inválida.');
    }

    if (dataValida(dataAdmissao) && dataValida(dataDemissao) && moment.utc(dataAdmissao, 'YYYY-MM-DD', true).isAfter(moment.utc(dataDemissao, 'YYYY-MM-DD', true), 'day')) {
      falha('dataDemissao', 'A data de admissão não pode ser posterior à data de demissão.');
    }

    if (!horaInicio) {
      falha('horaInicio', 'Informe a hora de início do expediente.');
    } else if (!horaValida(horaInicio)) {
      falha('horaInicio', 'A hora de início do expediente deve estar no formato HH:mm.');
    }

    if (!horaFim) {
      falha('horaFim', 'Informe a hora de fim do expediente.');
    } else if (!horaValida(horaFim)) {
      falha('horaFim', 'A hora de fim do expediente deve estar no formato HH:mm.');
    }

    if (horas.estado === 'invertida') {
      falha('horaFim', 'A hora de fim do expediente não pode ser anterior à hora de início.');
    }

    if (!periodicidade) {
      falha('periodicidade', 'Selecione a periodicidade do fechamento.');
    } else if (PERIODICIDADES.indexOf(periodicidade) === -1) {
      falha('periodicidade', 'A periodicidade do fechamento deve ser Mensal, Bimestral, Trimestral, Semestral ou Anual.');
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      fields: fields,
      value: {
        nome: nome,
        dataAdmissao: dataAdmissao,
        dataDemissao: dataDemissao || null,
        horaInicio: horaInicio,
        horaFim: horaFim,
        periodicidade: periodicidade
      }
    };
  }

  return {
    PERIODICIDADES: PERIODICIDADES,
    validate: validate,
    situacaoHoras: situacaoHoras,
    situacaoPeriodo: situacaoPeriodo,
    diasTrabalhados: diasTrabalhados,
    minutosTrabalhados: minutosTrabalhados,
    descreverHoras: descreverHoras,
    descreverDias: descreverDias,
    formatarData: formatarData,
    normalizarHora: normalizarHora
  };
});
