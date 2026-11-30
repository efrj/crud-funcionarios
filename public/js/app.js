(function ($) {
  'use strict';

  const regras = window.FuncionarioRegras;
  const campos = ['nome', 'dataAdmissao', 'dataDemissao', 'horaInicio', 'horaFim', 'periodicidade'];
  const feedbacks = {
    nome: '#erroNome',
    dataAdmissao: '#erroDataAdmissao',
    dataDemissao: '#erroDataDemissao',
    horaInicio: '#erroHoraInicio',
    horaFim: '#erroHoraFim',
    periodicidade: '#erroPeriodicidade'
  };
  let modal = null;
  let acaoPendente = null;
  let enviando = false;
  let tentativa = false;
  let listaPronta = false;

  $(function () {
    $.ajaxSetup({ cache: false });
    modal = new bootstrap.Modal(document.getElementById('modalConfirmacao'));
    preencherPeriodicidades();
    vincular();
    mostrar('lista');
    carregarLista();
  });

  function voltarParaLista() {
    limparStatus();
    mostrar('lista');
    carregarLista();
    $('#btnCadastrar').trigger('focus');
  }

  function vincular() {
    $('#btnCadastrar, #btnVazio').on('click', abrirNovo);
    $('#btnVoltar, #btnCancelarForm').on('click', voltarParaLista);
    $('#formFuncionario').on('submit', revisar);
    $('#' + campos.join(', #')).on('input change', aoEditarCampo);
    $('#corpoTabela').on('click', '.btn-editar', function () {
      abrirEdicao($(this).attr('data-id'));
    });
    $('#corpoTabela').on('click', '.btn-excluir', function () {
      const botao = $(this);
      abrirExclusao({
        id: botao.attr('data-id'),
        nome: botao.attr('data-nome'),
        dataAdmissao: botao.attr('data-admissao'),
        dataDemissao: botao.attr('data-demissao'),
        periodicidade: botao.attr('data-periodicidade')
      });
    });
    $('#modalConfirmar').on('click', executarAcao);
    $('#modalConfirmacao').on('hide.bs.modal', function (event) {
      if (enviando) {
        event.preventDefault();
      }
    });
    $('#modalConfirmacao').on('hidden.bs.modal', function () {
      acaoPendente = null;
      enviando = false;
      travarModal(false);
      $('#modalErro').addClass('d-none').text('');
    });
  }

  function preencherPeriodicidades() {
    const select = $('#periodicidade');
    select.empty().append($('<option>', { value: '', text: 'Selecione' }));
    regras.PERIODICIDADES.forEach(function (item) {
      select.append($('<option>', { value: item, text: item }));
    });
  }

  function mostrar(nome) {
    const lista = nome === 'lista';
    $('#viewLista').toggleClass('d-none', !lista);
    $('#viewForm').toggleClass('d-none', lista);
    $('#btnCadastrar').toggleClass('d-none', !lista);
    if (lista) {
      document.title = 'Funcionários';
      return;
    }
    document.title = $('#formFuncionario').attr('data-id') ? 'Editar funcionário' : 'Novo funcionário';
  }

  function limparStatus() {
    $('#statusLista').addClass('d-none').text('').removeClass('alert-success alert-danger');
  }

  function mostrarStatus(mensagem, erro) {
    $('#statusLista')
      .text(mensagem)
      .removeClass('d-none alert-success alert-danger')
      .addClass(erro ? 'alert-danger' : 'alert-success')
      .attr('role', erro ? 'alert' : 'status');
  }

  function limparErros() {
    $('#errosForm').addClass('d-none');
    $('#listaErros').empty();
    $('#formFuncionario .is-invalid').removeClass('is-invalid').removeAttr('aria-invalid');
    Object.keys(feedbacks).forEach(function (campo) {
      $(feedbacks[campo]).text('');
    });
  }

  function aplicarErros(resultado, focar) {
    $('#formFuncionario .is-invalid').removeClass('is-invalid').removeAttr('aria-invalid');
    Object.keys(feedbacks).forEach(function (campo) {
      $(feedbacks[campo]).text('');
    });
    const camposComErro = resultado.fields || {};
    Object.keys(camposComErro).forEach(function (campo) {
      $('#' + campo).addClass('is-invalid').attr('aria-invalid', 'true');
      if (feedbacks[campo]) {
        $(feedbacks[campo]).text(camposComErro[campo]);
      }
    });
    const lista = $('#listaErros').empty();
    resultado.errors.forEach(function (erro) {
      lista.append($('<li>').text(erro));
    });
    $('#errosForm').removeClass('d-none');
    if (focar) {
      $('#errosForm').trigger('focus');
    }
  }

  function texto(valor) {
    return $('<div>').text(valor == null ? '' : String(valor)).html();
  }

  function adicionarLinhaModal(container, termo, valor, mono) {
    const dt = $('<dt class="col-sm-5 text-body-secondary fw-semibold py-2 border-bottom">').text(termo);
    const dd = $('<dd class="col-sm-7 py-2 mb-0 border-bottom">').text(valor);
    if (mono) {
      dd.addClass('num');
    }
    container.append(dt, dd);
  }

  function lerFormulario() {
    return {
      nome: $('#nome').val(),
      dataAdmissao: $('#dataAdmissao').val(),
      dataDemissao: $('#dataDemissao').val(),
      horaInicio: $('#horaInicio').val(),
      horaFim: $('#horaFim').val(),
      periodicidade: $('#periodicidade').val()
    };
  }

  function atualizarCalculos() {
    const dados = lerFormulario();
    const horas = regras.situacaoHoras(dados.horaInicio, dados.horaFim);
    const periodo = regras.situacaoPeriodo(dados.dataAdmissao, dados.dataDemissao);
    const avisos = [];

    $('#linhaHoras, #linhaDias, #avisoCalculo').addClass('d-none');
    $('#avisoCalculo').text('');

    if (horas.estado === 'ok') {
      $('#cartaoInicio').text(horas.inicio);
      $('#cartaoFim').text(horas.fim);
      $('#cartaoHoras').text(regras.descreverHoras(horas.minutos));
      $('#linhaHoras').removeClass('d-none');
    } else if (horas.estado === 'invertida') {
      avisos.push('A hora de fim do expediente não pode ser anterior à hora de início.');
    }

    if (periodo.estado === 'ok') {
      $('#cartaoAdmissao').text(regras.formatarData(periodo.admissao));
      $('#cartaoDemissao').text(regras.formatarData(periodo.demissao));
      $('#cartaoDias').text(regras.descreverDias(periodo.dias));
      $('#linhaDias').removeClass('d-none');
    } else if (periodo.estado === 'invertida') {
      avisos.push('A data de admissão não pode ser posterior à data de demissão.');
    }

    if (avisos.length) {
      $('#avisoCalculo').text(avisos.join(' ')).removeClass('d-none');
    }

    const visivel = horas.estado === 'ok' || periodo.estado === 'ok' || avisos.length > 0;
    $('#cartaoPonto').toggleClass('d-none', !visivel);
  }

  function aoEditarCampo() {
    atualizarCalculos();
    if (!tentativa) {
      return;
    }
    const resultado = regras.validate(lerFormulario());
    if (resultado.ok) {
      limparErros();
      return;
    }
    aplicarErros(resultado, false);
  }

  function textoResumo(quantidade) {
    const ordem = 'da admissão mais antiga para a mais recente';
    if (!quantidade) {
      return 'Da admissão mais antiga para a mais recente.';
    }
    const rotulo = quantidade === 1 ? '1 funcionário' : quantidade + ' funcionários';
    return rotulo + ', ' + ordem + '.';
  }

  function linhaFuncionario(funcionario) {
    const demissao = funcionario.dataDemissao
      ? '<time datetime="' + texto(funcionario.dataDemissao) + '">' + texto(regras.formatarData(funcionario.dataDemissao)) + '</time>'
      : '<span class="badge text-bg-success">Em atividade</span>';
    return '<tr>' +
      '<th scope="row" data-label="Nome">' + texto(funcionario.nome) + '</th>' +
      '<td data-label="Data de admissão"><time datetime="' + texto(funcionario.dataAdmissao) + '">' + texto(regras.formatarData(funcionario.dataAdmissao)) + '</time></td>' +
      '<td data-label="Data de demissão">' + demissao + '</td>' +
      '<td data-label="Periodicidade do fechamento">' + texto(funcionario.periodicidade) + '</td>' +
      '<td class="acoes text-end">' +
        '<div class="d-inline-flex gap-2">' +
          '<button type="button" class="btn btn-outline-primary btn-sm btn-editar" data-id="' + texto(funcionario.id) + '">Editar</button>' +
          '<button type="button" class="btn btn-outline-danger btn-sm btn-excluir" data-id="' + texto(funcionario.id) + '" data-nome="' + texto(funcionario.nome) + '" data-admissao="' + texto(funcionario.dataAdmissao) + '" data-demissao="' + texto(funcionario.dataDemissao || '') + '" data-periodicidade="' + texto(funcionario.periodicidade) + '">Excluir</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }

  function renderLista(funcionarios) {
    listaPronta = true;
    $('#estadoCarregando, #estadoErro').addClass('d-none');
    $('#resumoLista').text(textoResumo(funcionarios.length));
    if (!funcionarios.length) {
      $('#tabelaWrap').addClass('d-none');
      $('#corpoTabela').empty();
      $('#estadoVazio').removeClass('d-none');
      return;
    }
    $('#estadoVazio').addClass('d-none');
    $('#corpoTabela').html(funcionarios.map(linhaFuncionario).join(''));
    $('#tabelaWrap').removeClass('d-none');
  }

  function carregarLista() {
    if (!listaPronta) {
      $('#estadoCarregando').removeClass('d-none');
      $('#estadoVazio, #estadoErro, #tabelaWrap').addClass('d-none');
    }
    $.getJSON('/api/funcionarios')
      .done(renderLista)
      .fail(function () {
        $('#estadoCarregando').addClass('d-none');
        if (!listaPronta) {
          $('#estadoErro').removeClass('d-none');
          return;
        }
        mostrarStatus('Não foi possível atualizar a lista.', true);
      });
  }

  function abrirNovo() {
    limparStatus();
    tentativa = false;
    limparErros();
    $('#formFuncionario').removeAttr('data-id')[0].reset();
    $('#tituloForm').text('Novo funcionário');
    $('#btnRevisar').text('Revisar cadastro');
    atualizarCalculos();
    mostrar('form');
    $('#nome').trigger('focus');
  }

  function preencherFormulario(funcionario) {
    tentativa = false;
    limparErros();
    $('#formFuncionario').attr('data-id', funcionario.id);
    $('#tituloForm').text('Editar funcionário');
    $('#btnRevisar').text('Revisar alterações');
    $('#nome').val(funcionario.nome);
    $('#dataAdmissao').val(funcionario.dataAdmissao);
    $('#dataDemissao').val(funcionario.dataDemissao || '');
    $('#horaInicio').val(funcionario.horaInicio);
    $('#horaFim').val(funcionario.horaFim);
    $('#periodicidade').val(funcionario.periodicidade);
    atualizarCalculos();
  }

  function abrirEdicao(id) {
    limparStatus();
    $.getJSON('/api/funcionarios/' + encodeURIComponent(id))
      .done(function (funcionario) {
        preencherFormulario(funcionario);
        mostrar('form');
        $('#nome').trigger('focus');
      })
      .fail(function () {
        mostrarStatus('Não foi possível abrir este funcionário.', true);
        carregarLista();
      });
  }

  function revisar(event) {
    event.preventDefault();
    tentativa = true;
    const resultado = regras.validate(lerFormulario());
    if (!resultado.ok) {
      aplicarErros(resultado, true);
      return;
    }
    limparErros();
    const id = $('#formFuncionario').attr('data-id') || '';
    acaoPendente = {
      tipo: id ? 'editar' : 'criar',
      id: id,
      value: resultado.value
    };
    preencherModalSalvar(resultado.value, Boolean(id));
    modal.show();
  }

  function preencherModalSalvar(valor, editando) {
    $('#modalTitulo').text(editando ? 'Confirmar alterações' : 'Confirmar cadastro');
    $('#modalPergunta').text(editando
      ? 'Confira os dados atualizados. Deseja realmente prosseguir?'
      : 'Confira os dados informados. Deseja realmente prosseguir?');
    const dados = $('#modalDados').empty();
    adicionarLinhaModal(dados, 'Nome', valor.nome, false);
    adicionarLinhaModal(dados, 'Data de admissão', regras.formatarData(valor.dataAdmissao), true);
    if (valor.dataDemissao) {
      adicionarLinhaModal(dados, 'Data de demissão', regras.formatarData(valor.dataDemissao), true);
      adicionarLinhaModal(dados, 'Dias trabalhados', regras.descreverDias(regras.diasTrabalhados(valor.dataAdmissao, valor.dataDemissao)), true);
    } else {
      adicionarLinhaModal(dados, 'Data de demissão', 'Não informada', false);
    }
    adicionarLinhaModal(dados, 'Hora de início', valor.horaInicio, true);
    adicionarLinhaModal(dados, 'Hora de fim', valor.horaFim, true);
    adicionarLinhaModal(dados, 'Horas por dia', regras.descreverHoras(regras.minutosTrabalhados(valor.horaInicio, valor.horaFim)), true);
    adicionarLinhaModal(dados, 'Periodicidade do fechamento', valor.periodicidade, false);
    $('#modalConfirmar').removeClass('btn-danger').addClass('btn-primary').text(editando ? 'Salvar alterações' : 'Cadastrar funcionário');
    $('#modalErro').addClass('d-none').text('');
  }

  function abrirExclusao(funcionario) {
    acaoPendente = { tipo: 'excluir', id: funcionario.id, value: funcionario };
    $('#modalTitulo').text('Confirmar exclusão');
    $('#modalPergunta').text('O funcionário ' + funcionario.nome + ' será excluído. Deseja realmente prosseguir?');
    const dados = $('#modalDados').empty();
    adicionarLinhaModal(dados, 'Nome', funcionario.nome, false);
    adicionarLinhaModal(dados, 'Data de admissão', regras.formatarData(funcionario.dataAdmissao), true);
    adicionarLinhaModal(dados, 'Data de demissão', funcionario.dataDemissao ? regras.formatarData(funcionario.dataDemissao) : 'Em atividade', false);
    adicionarLinhaModal(dados, 'Periodicidade do fechamento', funcionario.periodicidade, false);
    $('#modalConfirmar').removeClass('btn-primary').addClass('btn-danger').text('Excluir funcionário');
    $('#modalErro').addClass('d-none').text('');
    modal.show();
  }

  function travarModal(travado) {
    $('#modalConfirmar, #modalCancelar, #modalConfirmacao .btn-close').prop('disabled', travado);
  }

  function executarAcao() {
    if (!acaoPendente || enviando) {
      return;
    }
    const acao = acaoPendente;
    const botao = $('#modalConfirmar');
    const rotulo = botao.text();
    enviando = true;
    travarModal(true);
    botao.text(acao.tipo === 'excluir' ? 'Excluindo…' : acao.tipo === 'editar' ? 'Salvando…' : 'Cadastrando…');

    const requisicao = acao.tipo === 'excluir'
      ? $.ajax({ url: '/api/funcionarios/' + encodeURIComponent(acao.id), method: 'DELETE' })
      : $.ajax({
          url: acao.tipo === 'editar' ? '/api/funcionarios/' + encodeURIComponent(acao.id) : '/api/funcionarios',
          method: acao.tipo === 'editar' ? 'PUT' : 'POST',
          contentType: 'application/json',
          data: JSON.stringify(acao.value)
        });

    requisicao.done(function () {
      const mensagens = {
        criar: 'Funcionário cadastrado.',
        editar: 'Alterações salvas.',
        excluir: 'Funcionário excluído.'
      };
      enviando = false;
      acaoPendente = null;
      modal.hide();
      mostrarStatus(mensagens[acao.tipo], false);
      mostrar('lista');
      carregarLista();
    }).fail(function (xhr) {
      const corpo = xhr.responseJSON || {};
      if (xhr.status === 400 && corpo.errors && acao.tipo !== 'excluir') {
        enviando = false;
        modal.hide();
        aplicarErros({ errors: corpo.errors, fields: corpo.fields || {} }, true);
        return;
      }
      if (xhr.status === 404) {
        enviando = false;
        acaoPendente = null;
        modal.hide();
        mostrarStatus(corpo.message || 'Funcionário não encontrado.', true);
        mostrar('lista');
        carregarLista();
        return;
      }
      $('#modalErro').removeClass('d-none').text(corpo.message || 'Não foi possível concluir a operação.');
    }).always(function () {
      enviando = false;
      travarModal(false);
      if (acaoPendente) {
        botao.text(rotulo);
      }
    });
  }
}(jQuery));
