import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const CATEGORIAS = new Set(['A', 'B']);
const LIMITE_HORAS = 2;

function normalizarCodigo(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().toUpperCase().replace(/[\s/-]+/g, '_') : '';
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
    const processoId = typeof body?.processo_id === 'string' ? body.processo_id.trim() : '';
    if (!processoId) return Response.json({ error: 'Processo não informado.' }, { status: 400 });

    const service = base44.asServiceRole;
    const processo = await service.entities.ProcessoCNH.get(processoId).catch(
      (error: any) => error?.status === 404 ? null : Promise.reject(error),
    );
    if (!processo || processo.created_by_id !== user.id) {
      return Response.json({ error: 'Processo não encontrado para este usuário.' }, { status: 404 });
    }

    if (acao === 'listar') {
      const registros = await service.entities.ProgressoFormacaoPratica.filter({ processo_id: processo.id });
      return Response.json({ ok: true, registros: Array.isArray(registros) ? registros : [] });
    }

    if (acao !== 'salvar') return Response.json({ error: 'Ação inválida.' }, { status: 400 });

    const categoria = typeof body.categoria === 'string' ? body.categoria : '';
    const progressoEtapaId = typeof body.progresso_etapa_id === 'string' ? body.progresso_etapa_id.trim() : '';
    const horas = body.horas_concluidas;
    if (!CATEGORIAS.has(categoria)) return Response.json({ error: 'Categoria prática inválida.' }, { status: 400 });
    if (typeof horas !== 'number' || !Number.isFinite(horas) || horas < 0 || horas > LIMITE_HORAS) {
      return Response.json({ error: 'Informe uma quantidade de horas entre 0 e 2.' }, { status: 400 });
    }
    if (!progressoEtapaId) return Response.json({ error: 'Etapa de formação prática não informada.' }, { status: 400 });

    const progressoEtapa = await service.entities.ProgressoEtapa.get(progressoEtapaId).catch(
      (error: any) => error?.status === 404 ? null : Promise.reject(error),
    );
    if (!progressoEtapa || progressoEtapa.created_by_id !== user.id || progressoEtapa.processo_id !== processo.id) {
      return Response.json({ error: 'Etapa não pertence a este processo.' }, { status: 404 });
    }
    const etapa = await service.entities.EtapaCNH.get(progressoEtapa.etapa_id).catch(
      (error: any) => error?.status === 404 ? null : Promise.reject(error),
    );
    if (!etapa || etapa.codigo !== '15') {
      return Response.json({ error: 'Acompanhamento prático só pode ser vinculado à etapa de aulas práticas.' }, { status: 400 });
    }
    if (normalizarCodigo(processo.categoria_codigo) !== 'A_B') {
      return Response.json({ error: 'O acompanhamento separado está disponível apenas para processos das categorias A e B.' }, { status: 409 });
    }

    const existentes = await service.entities.ProgressoFormacaoPratica.filter({
      processo_id: processo.id,
      categoria,
    });
    const registrosExistentes = Array.isArray(existentes) ? existentes : [];
    if (registrosExistentes.length > 1) {
      return Response.json({ error: 'Foram encontrados registros duplicados desta formação. É necessária uma conferência administrativa antes de alterar.' }, { status: 409 });
    }

    const hoje = new Date();
    const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    const payload = {
      processo_id: processo.id,
      categoria,
      horas_concluidas: horas,
      data_conclusao: horas >= LIMITE_HORAS ? dataHoje : null,
    };
    if (registrosExistentes.length === 1) {
      await service.entities.ProgressoFormacaoPratica.update(registrosExistentes[0].id, payload);
    } else {
      await service.entities.ProgressoFormacaoPratica.create({
        ...payload,
        created_by_id: user.id,
      });
    }

    const registrosAtualizados = await service.entities.ProgressoFormacaoPratica.filter({ processo_id: processo.id });
    const registros = Array.isArray(registrosAtualizados) ? registrosAtualizados : [];
    const completas = ['A', 'B'].every((codigo) =>
      registros.some((registro: any) => registro.categoria === codigo && Number(registro.horas_concluidas) >= LIMITE_HORAS)
    );
    const horasTotais = registros.reduce((total: number, registro: any) =>
      total + Math.max(0, Math.min(LIMITE_HORAS, Number(registro.horas_concluidas) || 0)), 0);
    await service.entities.ProgressoEtapa.update(progressoEtapa.id, {
      status: completas ? 'CONCLUIDA' : 'EM_ANDAMENTO',
      percentual: completas ? 100 : Math.round((horasTotais / 4) * 100),
      data_conclusao: completas ? dataHoje : null,
    });

    return Response.json({ ok: true, registros });
  } catch {
    return Response.json({ error: 'Não foi possível processar o acompanhamento prático.' }, { status: 500 });
  }
}
