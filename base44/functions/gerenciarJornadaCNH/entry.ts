import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const STATUS_PERMITIDOS = new Set([
  'NAO_INICIADA', 'DISPONIVEL', 'EM_ANDAMENTO', 'AGUARDANDO',
  'CONCLUIDA', 'ATENCAO', 'NAO_APLICAVEL',
]);
const FORMAS_TEORICAS = new Set(['CNH_BRASIL', 'AUTOESCOLA', 'OUTRO', 'NAO_DEFINIDO']);

function normalizarCodigo(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().toUpperCase().replace(/[\s/-]+/g, '_') : '';
}

function dataValida(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

function condicaoAplicavel(dep: any, processo: any): boolean {
  if (dep.tipo !== 'CONDICIONAL') return true;
  if (!dep.condicao_campo || !dep.condicao_valor) return true;
  if (dep.condicao_campo === 'data_inicio_processo') {
    const inicio = processo?.data_inicio_processo;
    if (!inicio) return true;
    return String(inicio).slice(0, 10) >= dep.condicao_valor;
  }
  const valor = processo?.[dep.condicao_campo];
  if (dep.condicao_campo === 'forma_curso_teorico') return valor !== 'AUTOESCOLA';
  return valor === dep.condicao_valor;
}

function etapaNaoAplicavelPorCondicao(codigo: string, dependencias: any[], processo: any): boolean {
  return dependencias.some((dep) =>
    dep.etapa_codigo === codigo && dep.ativo !== false &&
    dep.tipo === 'CONDICIONAL' && !condicaoAplicavel(dep, processo)
  );
}

function resolverStatusEtapa(etapa: any, progresso: any, dependencias: any[], progressosMap: Record<string, any>, processo: any): string {
  if (progresso?.status === 'CONCLUIDA') return 'CONCLUIDA';
  if (progresso?.status === 'NAO_APLICAVEL') return 'NAO_APLICAVEL';
  if (progresso?.status === 'AGUARDANDO') return 'AGUARDANDO';
  if (progresso?.status === 'ATENCAO') return 'ATENCAO';

  const modalidadePraticaIndefinida = etapa.codigo === '17' &&
    !['INSTRUTOR_AUTONOMO', 'AUTOESCOLA'].includes(processo?.forma_curso_pratico);
  const deps = dependencias.filter((d) => d.etapa_codigo === etapa.codigo && d.ativo !== false);
  const somenteCondicionais = deps.length > 0 && deps.every((dep) => dep.tipo === 'CONDICIONAL');
  const condicionalNaoAplicavel = somenteCondicionais && !modalidadePraticaIndefinida &&
    deps.some((dep) => !condicaoAplicavel(dep, processo));
  if (condicionalNaoAplicavel) return 'NAO_APLICAVEL';

  const depsAplicaveis = deps.filter((dep) => modalidadePraticaIndefinida || condicaoAplicavel(dep, processo));
  const bloqueada = depsAplicaveis.some((dep) => {
    if (dep.tipo === 'RECOMENDADA') return false;
    const depProgresso = progressosMap[dep.etapa_dependencia_codigo];
    if (depProgresso?.status === 'CONCLUIDA' || depProgresso?.status === 'NAO_APLICAVEL') return false;
    if (etapaNaoAplicavelPorCondicao(dep.etapa_dependencia_codigo, dependencias, processo)) return false;
    return true;
  });
  if (bloqueada) return 'BLOQUEADA';
  if (progresso?.status === 'EM_ANDAMENTO') return 'EM_ANDAMENTO';
  return 'DISPONIVEL';
}

function calcularProgresso(progressos: any[], etapas: any[], dependencias: any[], processo: any): number {
  const porCodigo = new Map(etapas.map((etapa: any) => [etapa.codigo, etapa]));
  const progressosMap = Object.fromEntries(progressos.map((item: any) => [item.etapa_codigo, item]));
  const aplicaveis = progressos.filter((item: any) => {
    if (item.status === 'NAO_APLICAVEL') return false;
    const etapa: any = porCodigo.get(item.etapa_codigo);
    if (etapa?.obrigatoria === false) return false;
    if (!etapa || dependencias.length === 0) return true;
    return resolverStatusEtapa(etapa, item, dependencias, progressosMap, processo) !== 'NAO_APLICAVEL';
  });
  if (!aplicaveis.length) return 0;
  const concluidas = aplicaveis.filter((item: any) => item.status === 'CONCLUIDA');
  return Math.round((concluidas.length / aplicaveis.length) * 100);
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
    const acao = typeof body?.acao === 'string' ? body.acao : '';
    const service = base44.asServiceRole;

    async function obterProcesso(processoId: unknown) {
      if (typeof processoId !== 'string' || !processoId.trim()) return null;
      const processo = await service.entities.ProcessoCNH.get(processoId.trim()).catch(
        (error: any) => error?.status === 404 ? null : Promise.reject(error),
      );
      return processo?.created_by_id === user.id ? processo : null;
    }

    async function obterProgresso(progressoId: unknown) {
      if (typeof progressoId !== 'string' || !progressoId.trim()) return null;
      const progresso = await service.entities.ProgressoEtapa.get(progressoId.trim()).catch(
        (error: any) => error?.status === 404 ? null : Promise.reject(error),
      );
      if (!progresso?.processo_id) return null;
      const processo = await obterProcesso(progresso.processo_id);
      return processo ? { progresso, processo } : null;
    }

    if (acao === 'marcar_etapa_concluida' || acao === 'alterar_status_etapa') {
      const encontrado = await obterProgresso(body.progresso_id);
      if (!encontrado) return Response.json({ error: 'Etapa não encontrada para este usuário.' }, { status: 404 });
      const status = acao === 'marcar_etapa_concluida' ? 'CONCLUIDA' : body.status;
      if (!STATUS_PERMITIDOS.has(status)) return Response.json({ error: 'Status inválido.' }, { status: 400 });

      const etapa = await service.entities.EtapaCNH.get(encontrado.progresso.etapa_id).catch(
        (error: any) => error?.status === 404 ? null : Promise.reject(error),
      );
      if (!etapa) return Response.json({ error: 'Etapa de referência não encontrada.' }, { status: 404 });

      const categoriaProcesso = normalizarCodigo(encontrado.processo.categoria_codigo);
      const categoriaEtapa = normalizarCodigo(etapa.categoria || 'TODAS');
      const etapaAplicavel =
        categoriaEtapa === 'TODAS' ||
        (categoriaEtapa === 'A' && ['A', 'A_B'].includes(categoriaProcesso)) ||
        (categoriaEtapa === 'B' && ['B', 'A_B'].includes(categoriaProcesso)) ||
        (categoriaEtapa === 'A_B' && categoriaProcesso === 'A_B');
      if (!etapaAplicavel) {
        return Response.json({ error: 'Esta etapa não pertence à categoria da sua jornada.' }, { status: 409 });
      }

      const [todosProgressos, dependenciasAtivas] = await Promise.all([
        service.entities.ProgressoEtapa.filter({ processo_id: encontrado.processo.id }),
        service.entities.EtapaDependencia.filter({ ativo: true }),
      ]);
      const progressos = Array.isArray(todosProgressos) ? todosProgressos : [];
      const progressosMap = Object.fromEntries(progressos.map((item: any) => [item.etapa_codigo, item]));
      const statusEfetivo = resolverStatusEtapa(
        etapa,
        { ...encontrado.progresso, status: 'NAO_INICIADA' },
        Array.isArray(dependenciasAtivas) ? dependenciasAtivas : [],
        progressosMap,
        encontrado.processo,
      );

      if (status === 'CONCLUIDA' && statusEfetivo === 'BLOQUEADA') {
        return Response.json({ error: 'Conclua as etapas obrigatórias anteriores antes de concluir esta etapa.' }, { status: 409 });
      }
      if (status === 'CONCLUIDA' && statusEfetivo === 'NAO_APLICAVEL') {
        return Response.json({ error: 'Esta etapa não se aplica ao processo informado.' }, { status: 409 });
      }
      if (status === 'NAO_APLICAVEL' && statusEfetivo !== 'NAO_APLICAVEL') {
        return Response.json({ error: 'Esta etapa ainda é aplicável ao seu processo.' }, { status: 409 });
      }
      if (['DISPONIVEL', 'EM_ANDAMENTO'].includes(status) && ['BLOQUEADA', 'NAO_APLICAVEL'].includes(statusEfetivo)) {
        return Response.json({ error: 'O status solicitado não é permitido para esta etapa neste momento.' }, { status: 409 });
      }

      if (status === 'CONCLUIDA' && etapa.codigo === '15' &&
          categoriaProcesso === 'A_B') {
        const formacoes = await service.entities.ProgressoFormacaoPratica.filter({ processo_id: encontrado.processo.id });
        const completas = ['A', 'B'].every((codigo) =>
          (Array.isArray(formacoes) ? formacoes : []).some((registro: any) =>
            registro.categoria === codigo && Number(registro.horas_concluidas) >= 2
          )
        );
        if (!completas) {
          return Response.json({ error: 'Registre as duas formações práticas antes de concluir esta etapa.' }, { status: 409 });
        }
      }

      const hoje = new Date();
      const data = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
      const patch: Record<string, any> = { status };
      if (status === 'CONCLUIDA') {
        patch.percentual = 100;
        patch.data_conclusao = data;
      } else if (status === 'NAO_INICIADA' || status === 'DISPONIVEL') {
        patch.percentual = 0;
        patch.data_conclusao = null;
      }
      await service.entities.ProgressoEtapa.update(encontrado.progresso.id, patch);
      return Response.json({ ok: true });
    }

    if (acao === 'atualizar_forma_curso_teorico') {
      if (!FORMAS_TEORICAS.has(body?.forma)) return Response.json({ error: 'Modalidade inválida.' }, { status: 400 });
      const processo = await obterProcesso(body.processo_id);
      if (!processo) return Response.json({ error: 'Processo não encontrado para este usuário.' }, { status: 404 });
      await service.entities.ProcessoCNH.update(processo.id, {
        forma_curso_teorico: body.forma,
        data_ultima_atualizacao: new Date().toISOString(),
      });
      return Response.json({ ok: true });
    }

    if (acao === 'atualizar_data_inicio_processo') {
      if (!dataValida(body?.data)) return Response.json({ error: 'Data inválida.' }, { status: 400 });
      const processo = await obterProcesso(body.processo_id);
      if (!processo) return Response.json({ error: 'Processo não encontrado para este usuário.' }, { status: 404 });
      await service.entities.ProcessoCNH.update(processo.id, {
        data_inicio_processo: body.data,
        data_ultima_atualizacao: new Date().toISOString(),
      });
      return Response.json({ ok: true });
    }

    if (acao === 'atualizar_progresso_processo') {
      const processo = await obterProcesso(body.processo_id);
      if (!processo) return Response.json({ error: 'Processo não encontrado para este usuário.' }, { status: 404 });
      const [progressos, etapas, dependencias] = await Promise.all([
        service.entities.ProgressoEtapa.filter({ processo_id: processo.id }),
        service.entities.EtapaCNH.filter({ ativo: true }),
        service.entities.EtapaDependencia.filter({ ativo: true }),
      ]);
      const percentual = calcularProgresso(progressos || [], etapas || [], dependencias || [], processo);
      await service.entities.ProcessoCNH.update(processo.id, {
        percentual_progresso: percentual,
        data_ultima_atualizacao: new Date().toISOString(),
      });
      return Response.json({ ok: true, percentual });
    }

    return Response.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch {
    return Response.json({ error: 'Não foi possível atualizar a jornada.' }, { status: 500 });
  }
}
