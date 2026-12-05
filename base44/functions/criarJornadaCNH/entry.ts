import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const CATEGORIAS_PERMITIDAS = new Set(['A', 'B', 'A_B']);
const ORIGENS_PERMITIDAS = new Set(['CNH_BRASIL', 'DETRAN_SP', 'AUTOESCOLA', 'OUTRO', 'NAO_SEI']);
const FORMAS_TEORICAS = new Set(['CNH_BRASIL', 'AUTOESCOLA', 'OUTRO', 'NAO_DEFINIDO']);
const FORMAS_PRATICAS = new Set(['INSTRUTOR_AUTONOMO', 'AUTOESCOLA', 'OUTRO', 'NAO_DEFINIDO']);
const SITUACOES = new Set(['NAO_SEI', 'INICIO', 'ANDAMENTO', 'PERDIDO']);

function normalizarCodigo(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().toUpperCase().replace(/[\s/-]+/g, '_') : '';
}

function dataValida(valor: unknown): valor is string {
  if (valor === null || valor === undefined || valor === '') return true;
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Método não permitido' }, { status: 405, headers: { Allow: 'POST' } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user?.id) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ error: 'Dados da jornada inválidos.' }, { status: 400 });
    }

    const categoriaId = typeof body.categoria_id === 'string' ? body.categoria_id.trim() : '';
    const categoriaCodigo = normalizarCodigo(body.categoria_codigo);
    const origem = typeof body.origem_processo === 'string' ? body.origem_processo : 'NAO_SEI';
    const formaTeorica = typeof body.forma_curso_teorico === 'string' ? body.forma_curso_teorico : 'NAO_DEFINIDO';
    const formaPratica = typeof body.forma_curso_pratico === 'string' ? body.forma_curso_pratico : 'NAO_DEFINIDO';
    const situacao = typeof body.situacao === 'string' ? body.situacao : '';

    if (!categoriaId || !CATEGORIAS_PERMITIDAS.has(categoriaCodigo)) {
      return Response.json({ error: 'Selecione uma categoria válida.' }, { status: 400 });
    }
    if (!dataValida(body.data_inicio)) {
      return Response.json({ error: 'A data de início informada é inválida.' }, { status: 400 });
    }
    if (!ORIGENS_PERMITIDAS.has(origem) || !FORMAS_TEORICAS.has(formaTeorica) ||
        !FORMAS_PRATICAS.has(formaPratica) || (situacao && !SITUACOES.has(situacao))) {
      return Response.json({ error: 'Há opções inválidas nos dados da jornada.' }, { status: 400 });
    }

    const service = base44.asServiceRole;
    const categoria = await service.entities.CategoriaCNH.get(categoriaId).catch(
      (error: any) => error?.status === 404 ? null : Promise.reject(error),
    );
    if (!categoria || categoria.ativo === false || normalizarCodigo(categoria.codigo) !== categoriaCodigo) {
      return Response.json({ error: 'A categoria selecionada não está disponível.' }, { status: 400 });
    }

    const existentes = await service.entities.ProcessoCNH.filter({
      created_by_id: user.id,
      status: 'ATIVO',
      ativo: true,
    });
    let processo = Array.isArray(existentes) ? existentes[0] : null;

    if (!processo) {
      const now = new Date();
      const hoje = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const descricoes: Record<string, string> = {
        NAO_SEI: 'Ainda não começou',
        INICIO: 'Está começando',
        ANDAMENTO: 'Já realizou algumas etapas',
        PERDIDO: 'Não sabe em qual etapa parou',
      };
      processo = await service.entities.ProcessoCNH.create({
        categoria_id: categoria.id,
        categoria_codigo: categoria.codigo,
        estado: 'SP',
        status: 'ATIVO',
        data_inicio_jornada: hoje,
        data_inicio_processo: body.data_inicio || null,
        origem_processo: origem,
        forma_curso_teorico: formaTeorica,
        forma_curso_pratico: formaPratica,
        observacoes: situacao ? `Situação informada no cadastro: ${descricoes[situacao]}` : '',
        percentual_progresso: 0,
        data_ultima_atualizacao: now.toISOString(),
        ativo: true,
        created_by_id: user.id,
      });
    }

    const categoriaDoProcesso = normalizarCodigo(processo.categoria_codigo || categoria.codigo || categoriaCodigo);
    const etapasTodas = await service.entities.EtapaCNH.filter({ ativo: true });
    const etapasAplicaveis = (Array.isArray(etapasTodas) ? etapasTodas : []).filter((etapa: any) => {
      const categoriaEtapa = normalizarCodigo(etapa.categoria || 'TODAS');
      if (categoriaEtapa === 'TODAS') return true;
      if (categoriaEtapa === 'A') return categoriaDoProcesso === 'A' || categoriaDoProcesso === 'A_B';
      if (categoriaEtapa === 'B') return categoriaDoProcesso === 'B' || categoriaDoProcesso === 'A_B';
      if (categoriaEtapa === 'A_B') return categoriaDoProcesso === 'A_B';
      return false;
    }).sort((a: any, b: any) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));

    const existentesProgresso = await service.entities.ProgressoEtapa.filter({ processo_id: processo.id });
    const idsCriados = new Set((Array.isArray(existentesProgresso) ? existentesProgresso : []).map((item: any) => item.etapa_id));
    const pendentes = etapasAplicaveis.filter((etapa: any) => !idsCriados.has(etapa.id));
    if (pendentes.length) {
      await service.entities.ProgressoEtapa.bulkCreate(pendentes.map((etapa: any) => ({
        processo_id: processo.id,
        etapa_id: etapa.id,
        etapa_codigo: etapa.codigo,
        status: etapasAplicaveis[0]?.id === etapa.id ? 'DISPONIVEL' : 'NAO_INICIADA',
        percentual: 0,
        created_by_id: user.id,
      })));
    }

    return Response.json({ ok: true, processo });
  } catch {
    return Response.json({ error: 'Não foi possível criar a jornada. Tente novamente.' }, { status: 500 });
  }
}
