import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { hojeSP, listar, listarTodos, texto } from './shared/textoData.ts';
import { sincronizarEventoGoogle } from './shared/googleCalendarSync.ts';

/**
 * AGENDAMENTO PÚBLICO POR TOKEN.
 * A reserva é persistida primeiro no CAOS/Atlas. A sincronização Google é
 * posterior e recuperável: falha externa não apaga a aula nem perde a reserva.
 */
const HORA_INICIO = 7;
const HORA_FIM = 18;
const DIAS_A_FRENTE = 60;
const STATUS_OCUPAM = ['pendente', 'confirmada', 'concluida', 'remarcada'];
const TIPOS_AULA = ['Primeira Habilitação', 'Aperfeiçoamento', 'Exame Prático', 'Baliza', 'Outro'];
const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function somarDias(iso: string, dias: number): string {
  const data = new Date(`${iso}T12:00:00.000Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

function enderecoAluno(aluno: any): string {
  const linha = [texto(aluno?.endereco), texto(aluno?.numeroEndereco)].filter(Boolean).join(', ');
  return [
    linha,
    texto(aluno?.bairro),
    [texto(aluno?.cidade), texto(aluno?.estado)].filter(Boolean).join('/'),
    texto(aluno?.cep),
  ].filter(Boolean).join(' — ');
}

function tipoDaAula(programa: string): string {
  return TIPOS_AULA.includes(programa) ? programa : 'Outro';
}

async function matriculaPorToken(base44: any, token: string) {
  if (!TOKEN_RE.test(token)) return null;
  const [registro] = listar(
    await base44.asServiceRole.entities.Matricula.filter({ tokenAgendamento: token }, { limit: 1 }),
  );
  return registro || null;
}

async function aulasDaMatricula(base44: any, matriculaId: string) {
  return listarTodos((opcoes) => base44.asServiceRole.entities.Aula.filter(
    { matriculaId }, { ...opcoes, sort: 'date' },
  ));
}

function aulasRestantes(matricula: any, aulas: any[]): number {
  const total = Number(matricula?.quantidadeAulas) || 0;
  const ocupadas = aulas.filter((a) => STATUS_OCUPAM.includes(texto(a?.status))).length;
  return Math.max(0, total - ocupadas);
}

async function montarContexto(base44: any, matricula: any) {
  const aluno = matricula.alunoId
    ? await base44.asServiceRole.entities.Aluno.get(matricula.alunoId).catch(
        (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
      )
    : null;
  const aulas = await aulasDaMatricula(base44, matricula.id);
  return {
    ok: true,
    alunoNome: texto(matricula.alunoNome) || texto(aluno?.name),
    numeroMatricula: texto(matricula.numeroMatricula),
    pacoteNome: texto(matricula.pacoteNome),
    totalAulas: Number(matricula.quantidadeAulas) || 0,
    aulasAgendadas: aulas.filter((a) => STATUS_OCUPAM.includes(texto(a?.status))).length,
    restantes: aulasRestantes(matricula, aulas),
    local: enderecoAluno(aluno),
  };
}

async function sincronizarComRetorno(base44: any, aula: any) {
  try {
    const resultado = await sincronizarEventoGoogle(base44, aula);
    return {
      status: 'sincronizado',
      eventId: resultado.eventId,
      action: resultado.action,
      error: null,
    };
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : 'Falha ao sincronizar com Google Agenda.';
    await base44.asServiceRole.entities.Aula.update(aula.id, {
      googleCalendarSyncStatus: 'pendente',
      googleCalendarSyncError: mensagem.slice(0, 500),
      googleCalendarSyncUpdatedAt: new Date().toISOString(),
    }).catch(() => null);
    return { status: 'pendente', eventId: aula.googleCalendarEventId || null, error: mensagem };
  }
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const acao = texto(body?.acao) || 'contexto';

    if (!['link', 'contexto', 'agendar'].includes(acao)) {
      return Response.json({ error: 'Ação inválida.' }, { status: 400 });
    }

    if (acao === 'link') {
      const user = await base44.auth
        .me()
        .catch((e: any) => (e?.status === 401 ? null : Promise.reject(e)));
      if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
      if (user.role !== 'admin') {
        return Response.json({ error: 'Apenas administradores geram links de agendamento' }, { status: 403 });
      }
      const matriculaId = texto(body?.matriculaId);
      if (!matriculaId) return Response.json({ error: 'matriculaId é obrigatório' }, { status: 400 });
      const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch(
        (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
      );
      if (!matricula) return Response.json({ error: 'Matrícula não encontrada' }, { status: 404 });
      if (texto(matricula.status) !== 'ATIVA') {
        return Response.json({ error: 'Somente matrículas ativas podem gerar link de agendamento.' }, { status: 409 });
      }
      let token = texto(matricula.tokenAgendamento);
      if (!TOKEN_RE.test(token)) {
        token = crypto.randomUUID();
        await base44.asServiceRole.entities.Matricula.update(matricula.id, { tokenAgendamento: token });
      }
      return Response.json({ ok: true, token });
    }

    const token = texto(body?.token);
    if (!token) return Response.json({ error: 'Link de agendamento inválido.' }, { status: 400 });
    const matricula = await matriculaPorToken(base44, token);
    if (!matricula) return Response.json({ error: 'Link de agendamento inválido.' }, { status: 404 });
    if (texto(matricula.status) !== 'ATIVA') {
      return Response.json({ error: 'Esta matrícula não está ativa. Fale com a Leila.' }, { status: 409 });
    }

    if (acao === 'contexto') {
      const contexto = await montarContexto(base44, matricula);
      return Response.json({ ...contexto, status: texto(matricula.status) });
    }

    const date = texto(body?.date);
    const time = texto(body?.time);
    const observacoes = texto(body?.observacoes).slice(0, 300);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      return Response.json({ error: 'Escolha um dia e um horário válidos.' }, { status: 400 });
    }

    const hoje = hojeSP();
    if (date < hoje) return Response.json({ error: 'Esse dia já passou. Escolha outra data.' }, { status: 400 });
    if (date > somarDias(hoje, DIAS_A_FRENTE)) {
      return Response.json({ error: 'Escolha uma data dentro dos próximos 60 dias.' }, { status: 400 });
    }
    const hora = Number(time.slice(0, 2));
    const minuto = Number(time.slice(3));
    if (!Number.isFinite(hora) || !Number.isFinite(minuto) || minuto !== 0 || hora < HORA_INICIO || hora >= HORA_FIM) {
      return Response.json({ error: 'Horário fora do atendimento (07h às 18h).' }, { status: 400 });
    }
    if (new Date(`${date}T12:00:00-03:00`).getUTCDay() === 0) {
      return Response.json({ error: 'Não há aulas aos domingos.' }, { status: 400 });
    }

    const aulas = await aulasDaMatricula(base44, matricula.id);
    const jaMarcada = aulas.find(
      (a) => a?.date === date && a?.time === time && STATUS_OCUPAM.includes(texto(a?.status)),
    );
    if (jaMarcada) {
      // Retry da mesma solicitação repara apenas reservas ativas. Registros
      // remarcados/concluídos não devem ressuscitar eventos antigos no Google.
      const podeSincronizar = ['pendente', 'confirmada'].includes(texto(jaMarcada.status));
      const google = podeSincronizar
        ? await sincronizarComRetorno(base44, jaMarcada)
        : { status: 'ignorado', eventId: jaMarcada.googleCalendarEventId || null, error: null };
      const atualizada = await base44.asServiceRole.entities.Aula.get(jaMarcada.id).catch(() => jaMarcada);
      return Response.json({
        ok: true,
        ja_existia: true,
        aula: atualizada,
        googleCalendar: google,
        restantes: aulasRestantes(matricula, aulas),
      });
    }

    if (aulasRestantes(matricula, aulas) <= 0) {
      return Response.json(
        { error: 'Todas as aulas do pacote já foram agendadas. Fale com a Leila para renovar.' },
        { status: 409 },
      );
    }

    const doDia = await listarTodos((opcoes) =>
      base44.asServiceRole.entities.Aula.filter({ date }, opcoes),
    );
    const inicio = hora * 60 + minuto;
    const conflito = doDia.find((a) => {
      if (!STATUS_OCUPAM.includes(texto(a?.status))) return false;
      const partes = String(a?.time || '').split(':').map(Number);
      if (partes.length < 2 || !Number.isFinite(partes[0])) return false;
      const outroInicio = partes[0] * 60 + partes[1];
      return inicio < outroInicio + 60 && inicio + 60 > outroInicio;
    });
    if (conflito) {
      return Response.json({ error: 'Esse horário acabou de ser ocupado. Escolha outro.' }, { status: 409 });
    }

    try {
      const disponibilidade = await base44.functions.invoke('googleCalendarAvailability', { token });
      const dias = disponibilidade?.data?.days;
      const inicioIso = `${date}T${time}:00-03:00`;
      const livre =
        Array.isArray(dias) &&
        dias.some((dia: any) => dia?.date === date && (dia?.slots || []).some((s: any) => s?.start === inicioIso));
      if (!livre) {
        return Response.json(
          { error: 'Esse horário não está mais disponível. Atualize a agenda e escolha outro.' },
          { status: 409 },
        );
      }
    } catch {
      return Response.json(
        { error: 'Não foi possível confirmar a agenda agora. Tente novamente em instantes.' },
        { status: 503 },
      );
    }

    const aluno = matricula.alunoId
      ? await base44.asServiceRole.entities.Aluno.get(matricula.alunoId).catch(
          (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
        )
      : null;

    const criada = await base44.asServiceRole.entities.Aula.create({
      alunoId: matricula.alunoId,
      matriculaId: matricula.id,
      studentName: texto(matricula.alunoNome) || texto(aluno?.name) || 'Aluno',
      date,
      time,
      type: tipoDaAula(texto(matricula.programa)),
      location: enderecoAluno(aluno),
      status: 'pendente',
      notes: observacoes || 'Aula agendada pelo aluno pelo link de agendamento.',
      googleCalendarSyncStatus: 'pendente',
      googleCalendarSyncError: '',
    });

    const google = await sincronizarComRetorno(base44, criada);
    const atualizada = await base44.asServiceRole.entities.Aula.get(criada.id).catch(() => ({
      ...criada,
      googleCalendarSyncStatus: google.status,
    }));

    return Response.json({
      ok: true,
      ja_existia: false,
      aula: atualizada,
      googleCalendar: google,
      restantes: aulasRestantes(matricula, [...aulas, atualizada]),
    });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}