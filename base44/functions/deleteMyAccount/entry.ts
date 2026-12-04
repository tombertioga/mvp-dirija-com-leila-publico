import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

/**
 * Deletes the authenticated user's own account and CNH-area personal records.
 * The target user ID is always derived from the authenticated session.
 */
export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Método não permitido' }, { status: 405, headers: { Allow: 'POST' } });
  }

  try {
    const base44 = createClientFromRequest(req);
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user?.id) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    // This self-service endpoint is scoped to student accounts, not app administrators.
    if (user.role === 'admin') {
      return Response.json({ error: 'Contas administrativas devem ser encerradas pelo responsável do aplicativo.' }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Confirmação inválida' }, { status: 400 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body) || (body as { confirmation?: unknown }).confirmation !== 'EXCLUIR') {
      return Response.json({ error: 'Confirmação inválida' }, { status: 400 });
    }

    const service = base44.asServiceRole;

    // Delete the student's CNH progress and profile records only.
    const processes = await service.entities.ProcessoCNH.filter({ created_by_id: user.id });
    const processIds = Array.isArray(processes) ? processes.map((item: { id: string }) => item.id) : [];
    const progressByOwner = await service.entities.ProgressoEtapa.filter({ created_by_id: user.id });
    const progressByProcess = [];
    const practicalProgressByOwner = await service.entities.ProgressoFormacaoPratica.filter({ created_by_id: user.id });
    const practicalProgressByProcess = [];
    for (const processId of processIds) {
      const [records, practicalRecords] = await Promise.all([
        service.entities.ProgressoEtapa.filter({ processo_id: processId }),
        service.entities.ProgressoFormacaoPratica.filter({ processo_id: processId }),
      ]);
      if (Array.isArray(records)) progressByProcess.push(...records);
      if (Array.isArray(practicalRecords)) practicalProgressByProcess.push(...practicalRecords);
    }

    // Feedback is personal data too; only delete records attributed to this authenticated owner.
    const feedback = await service.entities.FeedbackConteudo.filter({ created_by_id: user.id });

    const progress = new Map<string, { id: string }>();
    for (const item of [...(Array.isArray(progressByOwner) ? progressByOwner : []), ...progressByProcess]) {
      if (item?.id) progress.set(item.id, item);
    }
    for (const item of progress.values()) {
      await service.entities.ProgressoEtapa.delete(item.id);
    }

    const practicalProgress = new Map<string, { id: string }>();
    for (const item of [
      ...(Array.isArray(practicalProgressByOwner) ? practicalProgressByOwner : []),
      ...practicalProgressByProcess,
    ]) {
      if (item?.id) practicalProgress.set(item.id, item);
    }
    for (const item of practicalProgress.values()) {
      await service.entities.ProgressoFormacaoPratica.delete(item.id);
    }

    for (const item of (Array.isArray(feedback) ? feedback : [])) {
      if (item?.id) await service.entities.FeedbackConteudo.delete(item.id);
    }

    for (const item of (Array.isArray(processes) ? processes : [])) {
      if (item?.id) await service.entities.ProcessoCNH.delete(item.id);
    }

    const profiles = await service.entities.UserProfile.filter({ created_by_id: user.id });
    for (const item of (Array.isArray(profiles) ? profiles : [])) {
      if (item?.id) await service.entities.UserProfile.delete(item.id);
    }

    // Delete the auth user last so earlier cleanup failures do not lock the user out mid-operation.
    await service.entities.User.delete(user.id);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Não foi possível concluir a exclusão da conta.' }, { status: 500 });
  }
}
