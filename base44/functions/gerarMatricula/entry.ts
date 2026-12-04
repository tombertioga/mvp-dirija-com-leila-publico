import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { formatarNumeroMatricula, proximaSequencia } from './shared/numeroMatricula.ts';
import { listar, listarTodos } from './shared/textoData.ts';

/**
 * CRIAÇÃO DE MATRICULA (entidade Matricula) — fonte de verdade de cada
 * contratação/jornada do aluno.
 *
 * - Número próprio sequencial e único por ano, no formato DCL-AAAA-NNNNNN,
 *   gerado aqui no backend. O CPF do aluno NUNCA é usado como número de
 *   matrícula (CPF é apenas identidade pessoal, validada no cadastro).
 * - Snapshot do pacote contratado (nome, aulas, duração, referência,
 *   desconto, valor contratado, validade) gravado na própria matrícula.
 * - Operação administrativa sequencial: uma única pessoa registra matrículas.
 *   O backend valida a matrícula ativa e consulta a sequência antes de criar.
 *   O Base44 não oferece atomicidade; não há exclusão automática de registros
 *   criados para tentar compensar uma colisão eventual.
 */

const MODALIDADES = ['CARRO', 'MOTO', 'CARRO_E_MOTO'];
const FORMAS_PAGAMENTO = ['pix', 'dinheiro', 'debito', 'credito', 'transferencia', 'outro'];

function texto(valor: any): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : '';
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    // --- Autenticação: apenas administradores registram matrículas ---
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem registrar matrículas' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const alunoId = texto(body?.alunoId);
    const modalidade = texto(body?.modalidade).toUpperCase();
    const pacoteId = texto(body?.pacoteId);
    if (!alunoId) return Response.json({ error: 'alunoId é obrigatório' }, { status: 400 });
    if (!MODALIDADES.includes(modalidade)) {
      return Response.json({ error: 'modalidade deve ser CARRO, MOTO ou CARRO_E_MOTO' }, { status: 400 });
    }
    if (!pacoteId) return Response.json({ error: 'pacoteId é obrigatório' }, { status: 400 });

    const aluno = await base44.asServiceRole.entities.Aluno.get(alunoId).catch(
      (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
    );
    if (!aluno) return Response.json({ error: 'Aluno não encontrado' }, { status: 404 });

    // Um CPF tem UMA matrícula ativa: aulas adicionais entram na matrícula existente.
    const ativas = listar(
      await base44.asServiceRole.entities.Matricula.filter({ alunoId, status: 'ATIVA' }, { limit: 5 }),
    );
    if (ativas.length > 0) {
      return Response.json(
        {
          error: `Este aluno já tem a matrícula ${texto(ativas[0].numeroMatricula)} ativa. Use "Vender mais aulas" na ficha do aluno.`,
          matriculaExistente: ativas[0],
        },
        { status: 409 },
      );
    }

    const pacote = await base44.asServiceRole.entities.PacoteAulas.get(pacoteId).catch(
      (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
    );
    if (!pacote) return Response.json({ error: 'Pacote não encontrado' }, { status: 404 });
    if (texto(pacote.status).toLowerCase() === 'inativo') {
      return Response.json({ error: 'Este pacote está inativo e não pode ser usado em uma nova matrícula.' }, { status: 409 });
    }

    const quantidadeInformada = body?.quantidadeAulas;
    const quantidadeAulas = quantidadeInformada !== undefined && quantidadeInformada !== null && quantidadeInformada !== ''
      ? Number(quantidadeInformada)
      : Number(pacote.quantidadeAulas);
    if (!Number.isSafeInteger(quantidadeAulas) || quantidadeAulas <= 0) {
      return Response.json({ error: 'A quantidade de aulas deve ser um número inteiro maior que zero.' }, { status: 400 });
    }
    const valorReferencia = Number(pacote.valorReferencia) || 0;
    const valorInformado = body?.valorContratado;
    const valorContratado = valorInformado !== undefined && valorInformado !== null && valorInformado !== ''
      ? Number(valorInformado)
      : valorReferencia;
    if (!Number.isFinite(valorContratado) || valorContratado < 0) {
      return Response.json({ error: 'O valor negociado deve ser um número válido, igual ou maior que zero.' }, { status: 400 });
    }
    const desconto = Math.max(0, valorReferencia - valorContratado);

    const dataMatricula = /^\d{4}-\d{2}-\d{2}$/.test(texto(body?.dataMatricula))
      ? texto(body?.dataMatricula)
      : new Date().toISOString().slice(0, 10);
    const validadeAte = /^\d{4}-\d{2}-\d{2}$/.test(texto(body?.validadeAte)) ? texto(body?.validadeAte) : undefined;
    const duracaoMinutos = Number(pacote.duracaoAulaMinutos) || 0;
    const formaPagamento = FORMAS_PAGAMENTO.includes(texto(body?.formaPagamento).toLowerCase())
      ? texto(body?.formaPagamento).toLowerCase()
      : undefined;

    const registro = {
      alunoId,
      alunoNome: texto(aluno.name) || 'Aluno',
      modalidade,
      pacoteId,
      pacoteNome: texto(pacote.nome) || 'Pacote sem nome',
      quantidadeAulas,
      duracaoAula: duracaoMinutos > 0 ? `${duracaoMinutos} min` : '1 hora',
      valorReferencia,
      desconto,
      valorContratado,
      formaPagamento,
      validadeAte,
      programa: texto(body?.programa) || texto(aluno.program),
      dataMatricula,
      status: 'ATIVA',
      observacoes: texto(body?.observacoes) || undefined,
    };

    // --- Número sequencial por ano ---
    // A operação é realizada por uma única administradora, de forma sequencial.
    // Avança apenas sobre números já existentes ANTES da criação. Não tenta
    // compensar colisões apagando registros: exclusão automática poderia remover
    // uma matrícula legítima e tornar a recuperação impossível.
    const ano = new Date().getFullYear();
    const existentes = await listarTodos((opcoes) =>
      base44.asServiceRole.entities.Matricula.filter({}, { ...opcoes, sort: '-numeroMatricula' }),
    );
    let sequencia = proximaSequencia(existentes.map((m: any) => m.numeroMatricula), ano);
    let numero = formatarNumeroMatricula(ano, sequencia);
    const MAX_AVANCOS = 100;
    for (let tentativa = 0; tentativa < MAX_AVANCOS; tentativa++) {
      const colisao = listar(
        await base44.asServiceRole.entities.Matricula.filter({ numeroMatricula: numero }, { limit: 5 }),
      );
      if (colisao.length === 0) break;
      sequencia += 1;
      numero = formatarNumeroMatricula(ano, sequencia);
    }
    const ultimaVerificacao = listar(
      await base44.asServiceRole.entities.Matricula.filter({ numeroMatricula: numero }, { limit: 5 }),
    );
    if (ultimaVerificacao.length > 0) {
      return Response.json(
        { error: 'Não foi possível reservar o próximo número de matrícula. Nenhum registro foi criado; tente novamente.' },
        { status: 503 },
      );
    }
    const criada = await base44.asServiceRole.entities.Matricula.create({ ...registro, numeroMatricula: numero });
    return Response.json({ ok: true, matricula: criada });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}