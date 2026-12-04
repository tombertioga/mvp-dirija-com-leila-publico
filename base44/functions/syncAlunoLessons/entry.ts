import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    // --- Autenticação ---
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem sincronizar aulas' }, { status: 403 });
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'JSON válido é obrigatório' }, { status: 400 });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Corpo deve ser um objeto JSON' }, { status: 400 });
    }

    const alunoId = body.alunoId;

    if (!alunoId || typeof alunoId !== 'string' || !alunoId.trim()) {
      return Response.json({ error: 'alunoId é obrigatório' }, { status: 400 });
    }

    // --- Verifica que o aluno existe antes de alterar qualquer dado ---
    let aluno;
    try {
      aluno = await base44.asServiceRole.entities.Aluno.get(alunoId);
    } catch {
      return Response.json({ error: 'Aluno não encontrado' }, { status: 404 });
    }
    if (!aluno) {
      return Response.json({ error: 'Aluno não encontrado' }, { status: 404 });
    }

    // --- Conta aulas concluídas via consulta filtrada no backend ---
    // Substitui o carregamento de todas as aulas + filtragem em JS por count(),
    // que executa a filtragem no servidor e retorna apenas o número.
    const concludedCount = await base44.asServiceRole.entities.Aula.count({
      alunoId,
      status: 'concluida',
    });

    // --- Atualiza o progresso do aluno com base nas aulas concluídas ---
    await base44.asServiceRole.entities.Aluno.update(alunoId, {
      lessonsDone: concludedCount,
    });

    return Response.json({ ok: true, alunoId, lessonsDone: concludedCount });
  } catch {
    // Erro interno inesperado — não expor detalhes internos na resposta.
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}