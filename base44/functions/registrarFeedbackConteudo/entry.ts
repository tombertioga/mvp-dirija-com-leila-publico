import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const TIPOS_PERMITIDOS = new Set([
  'AJUDOU',
  'NAO_AJUDOU',
  'DESATUALIZADO',
  'NAO_ENCONTREI',
  'OUTRO',
]);

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json(
      { error: 'Método não permitido' },
      { status: 405, headers: { Allow: 'POST' } },
    );
  }

  try {
    const base44 = createClientFromRequest(req);
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user?.id) {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const conteudoId = typeof body?.conteudo_id === 'string' ? body.conteudo_id.trim() : '';
    const tipo = typeof body?.tipo === 'string' ? body.tipo.trim() : '';

    if (!conteudoId || conteudoId.length > 128) {
      return Response.json({ error: 'Conteúdo inválido' }, { status: 400 });
    }
    if (!TIPOS_PERMITIDOS.has(tipo)) {
      return Response.json({ error: 'Tipo de feedback inválido' }, { status: 400 });
    }

    const service = base44.asServiceRole;
    const conteudo = await service.entities.ConteudoCNH.get(conteudoId).catch(
      (error: any) => error?.status === 404 ? null : Promise.reject(error),
    );
    if (!conteudo || conteudo.publicado !== true) {
      return Response.json({ error: 'Conteúdo não encontrado' }, { status: 404 });
    }

    const existentes = await service.entities.FeedbackConteudo.filter({
      created_by_id: user.id,
      conteudo_id: conteudoId,
    });
    if (Array.isArray(existentes) && existentes.length > 0) {
      return Response.json({ ok: true, alreadySubmitted: true });
    }

    await service.entities.FeedbackConteudo.create({
      conteudo_id: conteudoId,
      user_id: user.id,
      tipo,
      created_by_id: user.id,
    });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Não foi possível registrar o feedback.' }, { status: 500 });
  }
}
