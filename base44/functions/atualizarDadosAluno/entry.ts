import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { cpfValido, formatarCpf, normalizarCpf } from './shared/cpfValidacao.ts';
import { listarTodos } from './shared/textoData.ts';

const CAMPOS_PESSOAIS = [
  'name', 'cpf', 'dataNascimento', 'idade', 'sexo', 'phone', 'whatsapp',
  'email', 'endereco', 'numeroEndereco', 'bairro', 'cidade', 'estado',
  'cep', 'origemCadastro', 'program', 'startDate', 'parceiroId', 'notes',
];

function texto(valor: any): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : '';
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    let user;
    try { user = await base44.auth.me(); } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem atualizar alunos' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const alunoId = texto(body?.alunoId);
    if (!alunoId) return Response.json({ error: 'alunoId é obrigatório' }, { status: 400 });

    const atual = await base44.asServiceRole.entities.Aluno.get(alunoId).catch(
      (e: any) => e?.status === 404 ? null : Promise.reject(e),
    );
    if (!atual) return Response.json({ error: 'Aluno não encontrado' }, { status: 404 });

    const nome = texto(body?.name);
    if (!nome) return Response.json({ error: 'Informe o nome do aluno' }, { status: 400 });

    const cpfInformado = normalizarCpf(body?.cpf);
    if (cpfInformado && !cpfValido(cpfInformado)) {
      return Response.json({ error: 'CPF inválido: confira os dígitos ou deixe em branco' }, { status: 400 });
    }
    if (cpfInformado) {
      const alunos = await listarTodos((opcoes) =>
        base44.asServiceRole.entities.Aluno.filter({}, { ...opcoes, sort: '-created_date' }),
      );
      const duplicado = alunos.find((a: any) =>
        a.id !== alunoId && normalizarCpf(a?.cpf) === cpfInformado,
      );
      if (duplicado) {
        return Response.json(
          { error: `CPF já cadastrado para ${texto(duplicado.name) || 'outro aluno'}.` },
          { status: 409 },
        );
      }
    }

    const patch: Record<string, any> = {};
    for (const campo of CAMPOS_PESSOAIS) {
      if (body?.[campo] !== undefined) {
        patch[campo] = campo === 'cpf'
          ? (cpfInformado ? formatarCpf(cpfInformado) : '')
          : (typeof body[campo] === 'string' ? body[campo].trim() : body[campo]);
      }
    }
    patch.name = nome;
    const atualizado = await base44.asServiceRole.entities.Aluno.update(alunoId, patch);
    return Response.json({ ok: true, aluno: atualizado });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}