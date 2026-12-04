import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

/**
 * Compatibilidade com a rotina agendada antiga.
 * A aula não é concluída pela passagem do horário: a Leila registra a
 * conclusão manualmente na agenda, após verificar que a aula ocorreu.
 */
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => e?.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Apenas administradores' }, { status: 403 });
    return Response.json({
      ok: true,
      automatico_desativado: true,
      concluidas: 0,
      message: 'A conclusão automática está desativada. Registre a realização da aula manualmente na agenda.',
    });
  } catch {
    return Response.json({ error: 'Falha ao verificar rotina de conclusão automática.' }, { status: 500 });
  }
}
