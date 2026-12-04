import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { cpfValido, formatarCpf, normalizarCpf } from './shared/cpfValidacao.ts';
import { listarTodos } from './shared/textoData.ts';

/**
 * CADASTRO PESSOAL DO ALUNO — fonte única de cadastro (a tela Matrícula usa
 * apenas esta função; o Aluno guarda SOMENTE dados pessoais: identidade,
 * contato e endereço. Pacote, modalidade, valores e aulas ficam na Matricula).
 *
 * - CPF validado (dígitos verificadores) quando preenchido, e único:
 *   a função recusa (409) um CPF já cadastrado para outro aluno.
 * - O número do aluno (numeroCadastro, 001/002/...) é gerado aqui, sequencial.
 * - O CPF nunca é usado como número de matrícula.
 */

const CAMPOS_PESSOAIS = [
  'name',
  'cpf',
  'dataNascimento',
  'idade',
  'sexo',
  'phone',
  'whatsapp',
  'email',
  'endereco',
  'numeroEndereco',
  'bairro',
  'cidade',
  'estado',
  'cep',
  'origemCadastro',
  'program',
  'startDate',
  'parceiroId',
  'notes',
];

function texto(valor: any): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : '';
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    // --- Autenticação: apenas administradores cadastram alunos ---
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem cadastrar alunos' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const nome = texto(body?.name);
    if (!nome) return Response.json({ error: 'Informe o nome do aluno' }, { status: 400 });

    const cpfInformado = normalizarCpf(body?.cpf);
    if (cpfInformado && !cpfValido(cpfInformado)) {
      return Response.json({ error: 'CPF inválido: confira os dígitos ou deixe em branco' }, { status: 400 });
    }

    const alunos = await listarTodos((opcoes) =>
      base44.asServiceRole.entities.Aluno.filter({}, { ...opcoes, sort: '-created_date' }),
    );
    if (cpfInformado) {
      const duplicado = alunos.find((a: any) => normalizarCpf(a?.cpf) === cpfInformado);
      if (duplicado) {
        return Response.json(
          { error: `CPF já cadastrado para ${texto(duplicado.name) || 'outro aluno'}. Selecione o aluno existente em vez de duplicar.` },
          { status: 409 },
        );
      }
    }

    // Número do aluno: sequencial (001, 002, ...), mesma regra do Atlas.
    const maior = alunos.reduce((max: number, a: any) => {
      const numero = Number.parseInt(String(a?.numeroCadastro || '').replace(/\D/g, ''), 10);
      return Number.isFinite(numero) && numero > max ? numero : max;
    }, 0);
    const numeroCadastro = String(maior + 1).padStart(3, '0');

    // Somente campos pessoais: pacote, modalidade e valores vivem na Matricula.
    const registro: any = { numeroCadastro };
    for (const campo of CAMPOS_PESSOAIS) {
      const valor = body?.[campo];
      if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
        registro[campo] = valor;
      }
    }
    registro.name = nome;
    if (cpfInformado) registro.cpf = formatarCpf(cpfInformado);

    const criado = await base44.asServiceRole.entities.Aluno.create({
      ...registro,
      status: 'ativo',
      journeyStage: 'cadastro',
      packageStatus: 'ativo',
      paymentStatus: 'pendente',
      lessonsDone: 0,
      examResult: 'pendente',
      examScheduled: 'pendente',
    });

    return Response.json({ ok: true, aluno: criado });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}