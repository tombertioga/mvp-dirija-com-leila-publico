import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listarTodos, texto } from './shared/textoData.ts';

const STATUS = ['pendente', 'confirmada', 'concluida', 'cancelada', 'remarcada', 'faltou'];
const ATIVOS = ['pendente', 'confirmada'];
const TIPOS = ['Primeira Habilitação', 'Aperfeiçoamento', 'Exame Prático', 'Baliza', 'Outro'];
const TZ = '-03:00';

function dataValida(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const instante = Date.parse(v + 'T12:00:00' + TZ);
  return Number.isFinite(instante) && new Date(instante).toISOString().slice(0, 10) === v;
}
function minutos(v: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  if (!m) return -1;
  const h = Number(m[1]), n = Number(m[2]);
  return h <= 23 && n <= 59 ? h * 60 + n : -1;
}

function conflito(a: any, b: any): boolean {
  if (a.date !== b.date || !ATIVOS.includes(texto(a.status))) return false;
  const x = minutos(texto(a.time)), y = minutos(texto(b.time));
  return x >= 0 && y >= 0 && x < y + 60 && x + 60 > y;
}

async function aulasReservadasDaMatricula(service: any, matriculaId: string, ignorarAulaId = ''): Promise<number> {
  const resultado = await listarTodos((opcoes) => service.entities.Aula.filter({ matriculaId }, opcoes));
  return resultado.filter((a: any) =>
    a.id !== ignorarAulaId &&
    texto(a.type) !== 'Exame Prático' &&
    ['pendente', 'confirmada', 'concluida'].includes(texto(a.status))
  ).length;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => e?.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Apenas a Leila ou administradores autorizados podem gerenciar a agenda.' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const acao = texto(body.acao);
    const service = base44.asServiceRole;

    if (acao === 'criar') {
      const p = body.aula || {};
      const matriculaId = texto(p.matriculaId);
      if (!matriculaId) return Response.json({ error: 'Vincule a aula a uma matrícula.' }, { status: 400 });
      const matricula = await service.entities.Matricula.get(matriculaId).catch((e: any) => e?.status === 404 ? null : Promise.reject(e));
      if (!matricula || texto(matricula.status) !== 'ATIVA') return Response.json({ error: 'A matrícula não está ativa.' }, { status: 409 });
      const date = texto(p.date), time = texto(p.time);
      const tipoInformado = texto(p.type);
      // O exame prático não é aula do pacote: acontece no horário do Detran,
      // pode ter minutos quebrados e não consome a cota de aulas contratadas.
      const ehExame = tipoInformado === 'Exame Prático';
      const minutoInformado = minutos(time);
      const horarioInvalido = ehExame
        ? minutoInformado < 300 || minutoInformado > 1320
        : minutoInformado < 420 || minutoInformado > 1080 || minutoInformado % 60 !== 0;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || horarioInvalido) {
        return Response.json(
          {
            error: ehExame
              ? 'Data ou horário do exame inválido. Informe um horário entre 05h e 22h.'
              : 'Data ou horário inválido. Os horários vão das 07h às 18h, em horas cheias.',
          },
          { status: 400 },
        );
      }
      // A agenda normal só aceita datas futuras/hoje; o lançamento retroativo
      // (aula que já aconteceu) é liberado explicitamente pela tela do Atlas.
      const retroativa = p.retroativa === true || texto(p.retroativa) === 'true';
      const agora = new Date();
      const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
      if (retroativa && date > hoje) return Response.json({ error: 'O lançamento retroativo serve apenas para datas anteriores a hoje.' }, { status: 400 });
      if (!retroativa && date < hoje) return Response.json({ error: 'Escolha uma data futura ou hoje.' }, { status: 400 });
      if (new Date(date + 'T12:00:00' + TZ).getUTCDay() === 0) return Response.json({ error: 'Não há aulas aos domingos.' }, { status: 400 });
      const existentes = await listarTodos((opcoes) => service.entities.Aula.filter({ date }, opcoes));
      if (existentes.some((a: any) => conflito(a, { date, time, status: 'confirmada' }))) return Response.json({ error: 'Já existe uma aula nesse horário.' }, { status: 409 });
      const bloqueios = await listarTodos((opcoes) => service.entities.BloqueioAgenda.filter({ data: date }, opcoes));
      const inicio = minutos(time), fim = inicio + 60;
      const bloqueado = bloqueios.some((b: any) => {
        if (texto(b.status) === 'cancelado') return false;
        if (b.diaInteiro) return true;
        const bi = minutos(texto(b.horaInicio)), bf = minutos(texto(b.horaFim));
        return bi >= 0 && bf >= 0 && inicio < bf && fim > bi;
      });
      if (bloqueado) return Response.json({ error: 'Este horário está bloqueado na agenda.' }, { status: 409 });
      if (!ehExame) {
        const reservadas = await aulasReservadasDaMatricula(service, matriculaId);
        const limiteAulas = Number(matricula.quantidadeAulas);
        if (!Number.isSafeInteger(limiteAulas) || limiteAulas <= 0 || reservadas >= limiteAulas) {
          return Response.json({ error: 'O limite de aulas desta matrícula já foi reservado. Confira a quantidade contratada antes de agendar.' }, { status: 409 });
        }
      }
      const aluno = matricula.alunoId ? await service.entities.Aluno.get(matricula.alunoId).catch(() => null) : null;
      const concluir = retroativa && texto(p.status) === 'concluida';
      // Categoria do veículo: A (moto) ou B (carro). Em matrícula de carro e moto
      // a tela envia a escolha; sem ela, assume carro.
      const modalidade = texto(matricula.modalidade).toUpperCase();
      const categoriaInformada = texto(p.categoria).toUpperCase();
      const categoria = ['A', 'B'].includes(categoriaInformada)
        ? categoriaInformada
        : modalidade === 'MOTO' ? 'A' : 'B';
      const criada = await service.entities.Aula.create({
        alunoId: matricula.alunoId,
        matriculaId,
        studentName: texto(matricula.alunoNome) || texto(aluno?.name) || texto(p.studentName) || 'Aluno',
        date, time,
        type: TIPOS.includes(tipoInformado) ? tipoInformado : (TIPOS.includes(texto(matricula.programa)) ? texto(matricula.programa) : 'Outro'),
        categoria,
        location: ehExame
          ? texto(p.location)
          : (texto(p.location) || [texto(aluno?.endereco), texto(aluno?.numeroEndereco), texto(aluno?.bairro), texto(aluno?.cidade)].filter(Boolean).join(', ')),
        veiculoId: texto(p.veiculoId),
        status: concluir ? 'concluida' : 'confirmada',
        ...(concluir ? { concluidaEm: new Date().toISOString(), concluidaPor: texto(user.email) || texto(user.full_name) || 'Administrador' } : {}),
        notes: texto(p.notes),
      });
      return Response.json({ ok: true, aula: criada });
    }

    if (acao === 'editar') {
      const aulaId = texto(body.aulaId);
      const p = body.aula || {};
      if (!aulaId) return Response.json({ error: 'Aula não informada.' }, { status: 400 });
      const atual = await service.entities.Aula.get(aulaId).catch((e: any) => e?.status === 404 ? null : Promise.reject(e));
      if (!atual) return Response.json({ error: 'Aula não encontrada.' }, { status: 404 });
      // O vínculo da aula é definido na criação e não pode ser trocado pelo
      // payload de edição. Isso impede mover uma aula para outra matrícula/aluno
      // e contornar a cota de aulas ou a conferência de propriedade.
      if (p.matriculaId !== undefined && texto(p.matriculaId) !== texto(atual.matriculaId)) {
        return Response.json({ error: 'O vínculo da matrícula não pode ser alterado nesta edição.' }, { status: 400 });
      }
      if (p.alunoId !== undefined && texto(p.alunoId) !== texto(atual.alunoId)) {
        return Response.json({ error: 'O vínculo do aluno não pode ser alterado nesta edição.' }, { status: 400 });
      }
      if (p.status !== undefined && !STATUS.includes(texto(p.status))) {
        return Response.json({ error: 'Status da aula inválido.' }, { status: 400 });
      }
      if (atual.status === 'concluida' && p.status !== 'concluida') return Response.json({ error: 'Aula concluída não pode ser alterada por esta tela.' }, { status: 409 });
      if (p.status === 'concluida') {
        const fim = Date.parse(`${texto(p.date || atual.date)}T${texto(p.time || atual.time)}:00${TZ}`) + 60 * 60 * 1000;
        if (!Number.isFinite(fim) || fim > Date.now()) return Response.json({ error: 'A aula só pode ser concluída após o horário previsto.' }, { status: 409 });
      }
      // Valida o estado efetivo, inclusive quando a edição envia apenas campos parciais.
      // Isso evita contornar as regras omitindo "status" do payload.
      const statusEdicao = texto(p.status || atual.status);
      if (ATIVOS.includes(statusEdicao)) {
        const matriculaId = texto(atual.matriculaId);
        const matricula = await service.entities.Matricula.get(matriculaId).catch(() => null);
        if (!matricula || texto(matricula.status) !== 'ATIVA') return Response.json({ error: 'A matrícula precisa estar ativa.' }, { status: 409 });
        const ehExameEdicao = texto(p.type || atual.type) === 'Exame Prático';
        const eraExame = texto(atual.type) === 'Exame Prático';
        const estavaInativa = !ATIVOS.includes(texto(atual.status));
        // Só reconta a cota quando esta edição passa a consumir um lugar do pacote:
        // reativação de aula regular ou conversão de exame em aula regular.
        if (!ehExameEdicao && (estavaInativa || eraExame)) {
          const reservadas = await aulasReservadasDaMatricula(service, matriculaId, aulaId);
          const limiteAulas = Number(matricula.quantidadeAulas);
          if (!Number.isSafeInteger(limiteAulas) || limiteAulas <= 0 || reservadas >= limiteAulas) {
            return Response.json({ error: 'O limite de aulas desta matrícula já foi reservado. Confira a quantidade contratada antes de ativar esta aula.' }, { status: 409 });
          }
        }
        const date = texto(p.date || atual.date), time = texto(p.time || atual.time);
        const minutoEdicao = minutos(time);
        const horarioEdicaoInvalido = ehExameEdicao
          ? minutoEdicao < 300 || minutoEdicao > 1320
          : minutoEdicao < 420 || minutoEdicao > 1080 || minutoEdicao % 60 !== 0;
        if (!dataValida(date) || horarioEdicaoInvalido) {
          return Response.json(
            {
              error: ehExameEdicao
                ? 'Data ou horário do exame inválido. Informe um horário entre 05h e 22h.'
                : 'Data ou horário inválido. Os horários vão das 07h às 18h, em horas cheias.',
            },
            { status: 400 },
          );
        }
        if (new Date(date + 'T12:00:00-03:00').getUTCDay() === 0) return Response.json({ error: 'Não há aulas aos domingos.' }, { status: 400 });
        const doDia = await listarTodos((opcoes) => service.entities.Aula.filter({ date }, opcoes));
        if (doDia.some((a: any) => a.id !== aulaId && conflito(a, { date, time, status: 'confirmada' }))) return Response.json({ error: 'Já existe outra aula nesse horário.' }, { status: 409 });
        const bloqueios = await listarTodos((opcoes) => service.entities.BloqueioAgenda.filter({ data: date }, opcoes));
        const inicio = minutos(time), fim = inicio + 60;
        if (bloqueios.some((b: any) => {
          if (texto(b.status) === 'cancelado') return false;
          if (b.diaInteiro) return true;
          const bi = minutos(texto(b.horaInicio)), bf = minutos(texto(b.horaFim));
          return bi >= 0 && bf >= 0 && inicio < bf && fim > bi;
        })) return Response.json({ error: 'Este horário está bloqueado na agenda.' }, { status: 409 });
      }
      const permitidos = ['studentName','date','time','type','categoria','location','veiculoId','status','notes'];
      const patch = Object.fromEntries(Object.entries(p).filter(([k]) => permitidos.includes(k)));
      if (patch.categoria !== undefined) {
        const categoriaEdicao = texto(patch.categoria).toUpperCase();
        if (['A', 'B'].includes(categoriaEdicao)) patch.categoria = categoriaEdicao;
        else delete patch.categoria;
      }
      if (p.status === 'concluida') {
        patch.concluidaEm = new Date().toISOString();
        patch.concluidaPor = texto(user.email) || texto(user.full_name) || 'Administrador';
      }
      const atualizada = await service.entities.Aula.update(aulaId, patch);
      return Response.json({ ok: true, aula: atualizada });
    }

    if (acao === 'atualizar_status') {
      const aulaId = texto(body.aulaId), novoStatus = texto(body.status);
      if (!aulaId || !STATUS.includes(novoStatus)) return Response.json({ error: 'Aula ou status inválido.' }, { status: 400 });
      const aula = await service.entities.Aula.get(aulaId).catch((e: any) => e?.status === 404 ? null : Promise.reject(e));
      if (!aula) return Response.json({ error: 'Aula não encontrada.' }, { status: 404 });
      if (aula.status === 'concluida' && novoStatus !== 'concluida') return Response.json({ error: 'Uma aula concluída exige procedimento de correção auditável.' }, { status: 409 });
      if (ATIVOS.includes(novoStatus)) {
        const matriculaId = texto(aula.matriculaId);
        const matricula = matriculaId
          ? await service.entities.Matricula.get(matriculaId).catch((e: any) => e?.status === 404 ? null : Promise.reject(e))
          : null;
        if (!matricula || texto(matricula.status) !== 'ATIVA') {
          return Response.json({ error: 'A matrícula precisa estar ativa para reativar a aula.' }, { status: 409 });
        }

        const date = texto(aula.date), time = texto(aula.time);
        const ehExame = texto(aula.type) === 'Exame Prático';
        const minuto = minutos(time);
        const horarioInvalido = ehExame
          ? minuto < 300 || minuto > 1320
          : minuto < 420 || minuto > 1080 || minuto % 60 !== 0;
        if (!dataValida(date) || horarioInvalido) {
          return Response.json({ error: 'A data ou o horário da aula é inválido.' }, { status: 400 });
        }
        const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
        if (date < hoje) return Response.json({ error: 'Não é possível reativar uma aula com data passada. Registre a ocorrência apropriada.' }, { status: 409 });
        if (new Date(date + 'T12:00:00-03:00').getUTCDay() === 0) {
          return Response.json({ error: 'Não há aulas aos domingos.' }, { status: 400 });
        }

        if (!ehExame) {
          const reservadas = await aulasReservadasDaMatricula(service, matriculaId, aulaId);
          const limiteAulas = Number(matricula.quantidadeAulas);
          if (!Number.isSafeInteger(limiteAulas) || limiteAulas <= 0 || reservadas >= limiteAulas) {
            return Response.json({ error: 'O limite de aulas desta matrícula já foi reservado.' }, { status: 409 });
          }
        }

        const doDia = await listarTodos((opcoes) => service.entities.Aula.filter({ date }, opcoes));
        if (doDia.some((outra: any) => outra.id !== aulaId && conflito(outra, { date, time, status: novoStatus }))) {
          return Response.json({ error: 'Já existe outra aula nesse horário.' }, { status: 409 });
        }
        const bloqueios = await listarTodos((opcoes) => service.entities.BloqueioAgenda.filter({ data: date }, opcoes));
        const inicio = minuto, fim = inicio + 60;
        if (bloqueios.some((b: any) => {
          if (texto(b.status) === 'cancelado') return false;
          if (b.diaInteiro) return true;
          const bi = minutos(texto(b.horaInicio)), bf = minutos(texto(b.horaFim));
          return bi >= 0 && bf >= 0 && inicio < bf && fim > bi;
        })) {
          return Response.json({ error: 'Este horário está bloqueado na agenda.' }, { status: 409 });
        }
      }
      if (novoStatus === 'concluida') {
        const fim = Date.parse(`${aula.date}T${texto(aula.time)}:00${TZ}`) + 60 * 60 * 1000;
        if (!Number.isFinite(fim) || fim > Date.now()) return Response.json({ error: 'A aula só pode ser concluída após o horário previsto.' }, { status: 409 });
      }
      const patch: Record<string, unknown> = { status: novoStatus };
      if (novoStatus === 'concluida') {
        patch.concluidaEm = new Date().toISOString();
        patch.concluidaPor = texto(user.email) || texto(user.full_name) || 'Administrador';
      }
      const atualizada = await service.entities.Aula.update(aulaId, patch);
      return Response.json({ ok: true, aula: atualizada });
    }

    return Response.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'Erro interno ao gerenciar aula.' }, { status: 500 });
  }
}