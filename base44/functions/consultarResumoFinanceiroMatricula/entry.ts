import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { apurarFinanceiroMatricula } from './shared/apurarFinanceiroMatricula.ts';

const texto = (valor: unknown): string => typeof valor === 'string' ? valor.trim() : '';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    let usuario: any;
    try {
      usuario = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!usuario) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (usuario.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem consultar o resumo financeiro da matrícula' }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Corpo JSON inválido' }, { status: 400 });
    }
    const matriculaId = texto(body.matriculaId);
    if (!matriculaId || matriculaId.length > 200) {
      return Response.json({ error: 'matriculaId é obrigatório e deve ser válido' }, { status: 400 });
    }

    const resumo = await apurarFinanceiroMatricula(base44, matriculaId);
    if (!resumo) return Response.json({ error: 'Matrícula não encontrada' }, { status: 404 });
    return Response.json({ ok: true, resumo });
  } catch {
    // Paginação incompleta ou falha de consulta não pode virar saldo parcial.
    return Response.json({ error: 'Não foi possível apurar o financeiro completo desta matrícula. Tente novamente.' }, { status: 503 });
  }
}
