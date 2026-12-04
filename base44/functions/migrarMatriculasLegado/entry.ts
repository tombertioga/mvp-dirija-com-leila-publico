import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { formatarNumeroMatricula, proximaSequencia } from './shared/numeroMatricula.ts';
import { listar, listarTodos } from './shared/textoData.ts';

/**
 * MIGRAÇÃO PARA MATRICULA COMO FONTE ÚNICA DE VERDADE
 *
 * Executada uma vez (e reexecutável com segurança — é idempotente):
 * 1. Para cada aluno sem matrícula, cria a matrícula inicial a partir da
 *    contratação legada ativa (preferida) ou, sem contratação, do pacote
 *    registrado no cadastro antigo (package/packageValue/lessonsTotal).
 *    O estado de exame do cadastro antigo é preservado nos campos de exame
 *    da própria matrícula.
 * 2. Vincula registros órfãos (recebimentos, previsões, aulas e contratos sem
 *    matrícula) à única matrícula do aluno, quando ela for única. Alunos com
 *    várias matrículas ficam para conferência manual.
 *
 * Nenhum registro é apagado; os campos antigos do Aluno permanecem gravados
 * apenas como histórico oculto.
 */

const MODALIDADES = ['CARRO', 'MOTO', 'CARRO_E_MOTO'];
const MAX_TENTATIVAS_NUMERO = 3;

function texto(valor: any): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : '';
}

function listar(resultado: any): any[] {
  return Array.isArray(resultado) ? resultado : resultado?.items || [];
}

function dataValida(valor: any): string | undefined {
  return /^\d{4}-\d{2}-\d{2}$/.test(texto(valor)) ? texto(valor) : undefined;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem executar a migração' }, { status: 403 });
    }

    const [alunos, matriculasExistentes, contratacoes, pacotes, recebimentos, previsoes, aulas, contratos] =
      await Promise.all([
        listarTodos((opcoes) => base44.asServiceRole.entities.Aluno.filter({}, { ...opcoes, sort: '-created_date' })),
        listarTodos((opcoes) => base44.asServiceRole.entities.Matricula.filter({}, { ...opcoes, sort: '-numeroMatricula' })),
        listarTodos((opcoes) => base44.asServiceRole.entities.ContratacaoAluno.filter({}, opcoes)),
        listarTodos((opcoes) => base44.asServiceRole.entities.PacoteAulas.filter({}, opcoes)),
        listarTodos((opcoes) => base44.asServiceRole.entities.RecebimentoAluno.filter({}, opcoes)),
        listarTodos((opcoes) => base44.asServiceRole.entities.PrevisaoRecebimento.filter({}, opcoes)),
        listarTodos((opcoes) => base44.asServiceRole.entities.Aula.filter({}, opcoes)),
        listarTodos((opcoes) => base44.asServiceRole.entities.ContratoAluno.filter({}, opcoes)),
      ]);

    const ano = new Date().getFullYear();
    const hoje = new Date().toISOString().slice(0, 10);
    let sequencia = proximaSequencia(matriculasExistentes.map((m: any) => m.numeroMatricula), ano);
    const todas = [...matriculasExistentes];
    const criadas: any[] = [];
    let alunosSemDados = 0;
    const contratacoesLegadasAmbiguas: any[] = [];

    const criar = async (dados: any): Promise<any | null> => {
      for (let tentativa = 0; tentativa < MAX_TENTATIVAS_NUMERO; tentativa++) {
        const numero = formatarNumeroMatricula(ano, sequencia);
        const colisao = listar(
          await base44.asServiceRole.entities.Matricula.filter({ numeroMatricula: numero }, { limit: 5 }),
        );
        if (colisao.length > 0) {
          sequencia += 1;
          continue;
        }
        const criada = await base44.asServiceRole.entities.Matricula.create({ ...dados, numeroMatricula: numero });
        const depois = listar(
          await base44.asServiceRole.entities.Matricula.filter({ numeroMatricula: numero }, { limit: 5 }),
        );
        if (depois.filter((m: any) => m.id !== criada.id).length > 0) {
          try {
            await base44.asServiceRole.entities.Matricula.delete(criada.id);
          } catch {
            /* best-effort */
          }
          sequencia += 1;
          continue;
        }
        sequencia += 1;
        todas.push(criada);
        return criada;
      }
      return null;
    };

    // --- 1. Matrícula inicial para cada aluno sem nenhuma ---
    for (const aluno of alunos) {
      if (todas.some((m: any) => m.alunoId === aluno.id)) continue;

      const contratacoesAtivas = contratacoes.filter(
        (c: any) => c.alunoId === aluno.id && c.status !== 'cancelada',
      );
      const temDadosLegado =
        Number(aluno.lessonsTotal) > 0 || Number(aluno.packageValue) > 0 || Boolean(texto(aluno.package));
      if (!contratacoesAtivas.length && !temDadosLegado) {
        alunosSemDados += 1;
        continue;
      }

      const modalidade = MODALIDADES.includes(aluno.tipoVeiculo) ? aluno.tipoVeiculo : 'CARRO';
      const programa = texto(aluno.program);
      const resultadoExame = ['pendente', 'passou', 'reprovou'].includes(aluno.examResult)
        ? aluno.examResult
        : 'pendente';
      const agendamentoExame = ['pendente', 'sim', 'nao'].includes(aluno.examScheduled)
        ? aluno.examScheduled
        : 'pendente';
      const encaminhadoExame =
        Boolean(aluno.examScheduled === 'sim') || Boolean(texto(aluno.examDate)) || resultadoExame !== 'pendente';
      const concluida = aluno.journeyStage === 'concluido' || resultadoExame === 'passou';

      const baseRegistro: any = {
        alunoId: aluno.id,
        alunoNome: texto(aluno.name) || 'Aluno',
        modalidade,
        programa,
        encaminhadoExame,
        dataExame: dataValida(aluno.examDate),
        resultadoExame,
        agendamentoExame,
        status: concluida ? 'CONCLUIDA' : 'ATIVA',
      };
      if (texto(aluno.examFeedback)) baseRegistro.feedbackExame = texto(aluno.examFeedback);

      if (contratacoesAtivas.length > 1) {
        // Não escolher automaticamente entre contratos legados concorrentes:
        // isso poderia criar duas matrículas ativas e vincular pagamentos/aulas
        // à contratação errada. O caso fica explícito para conferência manual.
        contratacoesLegadasAmbiguas.push({
          aluno: texto(aluno.name),
          alunoId: aluno.id,
          contratacoes: contratacoesAtivas.map((c: any) => ({
            id: c.id,
            dataContratacao: texto(c.dataContratacao),
            descricao: texto(c.descricao),
            valorContratado: Number(c.valorContratado) || 0,
          })),
        });
        continue;
      }

      if (contratacoesAtivas.length === 1) {
        const contratacao = contratacoesAtivas[0];
        const pacote = pacotes.find((p: any) => p.id === contratacao.pacoteId);
        const criada = await criar({
          ...baseRegistro,
          pacoteId: texto(contratacao.pacoteId) || undefined,
          pacoteNome: texto(pacote?.nome) || texto(contratacao.descricao) || 'Pacote não identificado',
          quantidadeAulas: Math.max(1, Number(contratacao.quantidadeAulas) || 1),
          duracaoAula: pacote?.duracaoAulaMinutos ? `${Number(pacote.duracaoAulaMinutos)} min` : '',
          valorReferencia: Number(contratacao.valorReferencia) || Number(contratacao.valorContratado) || 0,
          desconto: Math.max(
            0,
            (Number(contratacao.valorReferencia) || 0) - (Number(contratacao.valorContratado) || 0),
          ),
          valorContratado: Number(contratacao.valorContratado) || 0,
          validadeAte: dataValida(contratacao.validadeAte),
          dataMatricula:
            dataValida(contratacao.dataContratacao) ||
            dataValida(aluno.startDate) ||
            String(aluno.created_date || '').slice(0, 10) ||
            hoje,
          observacoes:
            'Matrícula gerada automaticamente da contratação legada. Confira modalidade, valores e vínculos.',
        });
        if (criada) {
          criadas.push({ numeroMatricula: criada.numeroMatricula, aluno: texto(aluno.name), origem: 'contratação legada' });
        }
      } else {
        const nomePacote = texto(aluno.package);
        const pacote = pacotes.find(
          (p: any) => String(p.nome || '').trim().toLowerCase() === nomePacote.toLowerCase(),
        );
        const referencia = Number(pacote?.valorReferencia) || Number(aluno.packageValue) || 0;
        const criada = await criar({
          ...baseRegistro,
          pacoteId: pacote?.id,
          pacoteNome: texto(pacote?.nome) || nomePacote || 'Pacote do cadastro antigo',
          quantidadeAulas: Math.max(1, Number(aluno.lessonsTotal) || Number(pacote?.quantidadeAulas) || 1),
          duracaoAula: pacote?.duracaoAulaMinutos ? `${Number(pacote.duracaoAulaMinutos)} min` : '',
          valorReferencia: referencia,
          desconto: Math.max(0, referencia - (Number(aluno.packageValue) || 0)),
          valorContratado: Number(aluno.packageValue) || 0,
          dataMatricula: dataValida(aluno.startDate) || String(aluno.created_date || '').slice(0, 10) || hoje,
          observacoes:
            'Matrícula gerada automaticamente do pacote registrado no cadastro antigo. Confira modalidade, valores e vínculos.',
        });
        if (criada) {
          criadas.push({ numeroMatricula: criada.numeroMatricula, aluno: texto(aluno.name), origem: 'cadastro antigo' });
        }
      }
    }

    // --- 2. Vínculo dos registros órfãos à matrícula única do aluno ---
    const vinculos = { recebimentos: 0, previsoes: 0, aulas: 0, contratos: 0 };
    const alunosComVariasMatriculas: any[] = [];

    const vincularEmLotes = async (registros: any[], campo: string, entidade: string, matriculaId: string) => {
      let vinculados = 0;
      for (let i = 0; i < registros.length; i += 500) {
        const lote = registros.slice(i, i + 500).map((r: any) => ({ id: r.id, [campo]: matriculaId }));
        await base44.asServiceRole.entities[entidade].bulkUpdate(lote);
        vinculados += lote.length;
      }
      return vinculados;
    };

    for (const aluno of alunos) {
      const doAluno = todas.filter((m: any) => m.alunoId === aluno.id && m.status !== 'CANCELADA');
      if (doAluno.length !== 1) {
        if (doAluno.length > 1) {
          alunosComVariasMatriculas.push({ aluno: texto(aluno.name), matriculas: doAluno.length });
        }
        continue;
      }
      const matriculaId = doAluno[0].id;

      vinculos.recebimentos += await vincularEmLotes(
        recebimentos.filter((r: any) => !r.matriculaId && r.alunoId === aluno.id),
        'matriculaId',
        'RecebimentoAluno',
        matriculaId,
      );
      vinculos.previsoes += await vincularEmLotes(
        previsoes.filter((p: any) => !p.matriculaId && p.alunoId === aluno.id),
        'matriculaId',
        'PrevisaoRecebimento',
        matriculaId,
      );
      vinculos.aulas += await vincularEmLotes(
        aulas.filter((a: any) => !a.matriculaId && a.alunoId === aluno.id),
        'matriculaId',
        'Aula',
        matriculaId,
      );
      vinculos.contratos += await vincularEmLotes(
        contratos.filter((c: any) => !c.matricula_id && c.aluno_id === aluno.id),
        'matricula_id',
        'ContratoAluno',
        matriculaId,
      );
    }

    return Response.json({
      ok: true,
      relatorio: {
        matriculasCriadas: criadas,
        alunosSemDados,
        contratacoesLegadasAmbiguas,
        vinculos,
        alunosComVariasMatriculas,
      },
    });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}