import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const rawRefCode = body?.refCode;

    if (typeof rawRefCode !== 'string' || !rawRefCode.trim() || rawRefCode.length > 100) {
      return Response.json({ error: 'refCode inválido' }, { status: 400 });
    }
    const refCode = rawRefCode.trim();

    const partners = await base44.asServiceRole.entities.Parceiro.filter({ refCode });

    if (!partners || partners.length === 0) {
      return Response.json({ error: 'Parceiro não encontrado' }, { status: 404 });
    }
    if (partners.length > 1) {
      // Do not attribute a visit arbitrarily when refCode is duplicated.
      return Response.json({ error: 'Código de parceiro ambíguo' }, { status: 409 });
    }

    const partner = partners[0];
    if (partner.active === false) {
      return Response.json({ error: 'Parceiro inativo' }, { status: 410 });
    }
    const currentCount = Number(partner.totalVisits ?? 0);
    if (!Number.isSafeInteger(currentCount) || currentCount < 0) {
      return Response.json({ error: 'Contador de visitas inválido' }, { status: 500 });
    }
    const newCount = currentCount + 1;
    await base44.asServiceRole.entities.Parceiro.update(partner.id, {
      totalVisits: newCount,
    });

    return Response.json({ ok: true, refCode, totalVisits: newCount });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}