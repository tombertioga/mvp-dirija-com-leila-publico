import { useState } from "react";
import MobileSelect from "@/components/ui/mobile-select";
import { Button } from "@/components/ds/index";
import { useToast } from "@/components/ui/use-toast";
import { MessageCircle } from "lucide-react";
import { linkWhatsApp, mensagemAulasAgendadas, resumoPacote } from "@/lib/agendamentoAula";

const STATUS_INATIVOS = ["cancelada", "faltou", "concluida"];

/** Aulas agendadas do aluno (não canceladas nem já realizadas), em ordem de data e horário. */
const aulasAgendadas = (aulas) =>
  aulas
    .filter((aula) => !STATUS_INATIVOS.includes(aula.status))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

/** Envia, em uma só mensagem, todas as aulas agendadas de um aluno. */
export default function EnviarAulasPanel({ aulas = [], alunos = [], matriculas = [] }) {
  const { toast } = useToast();
  const [alunoSelecionado, setAlunoSelecionado] = useState("");

  const futuras = aulasAgendadas(aulas);
  const grupos = [];
  futuras.forEach((aula) => {
    const chave = aula.alunoId || aula.studentName || "sem-aluno";
    let grupo = grupos.find((item) => item.chave === chave);
    if (!grupo) {
      const aluno = alunos.find((a) => a.id === aula.alunoId) || null;
      grupo = {
        chave,
        aluno,
        nome: aluno?.name || aula.studentName || "Aluno",
        aulas: [],
      };
      grupos.push(grupo);
    }
    grupo.aulas.push(aula);
  });

  const selecionado = grupos.find((item) => item.chave === alunoSelecionado) || grupos[0] || null;

  const enviar = () => {
    if (!selecionado) return;
    const matricula = matriculas.find((m) => m.id === selecionado.aulas[0]?.matriculaId);
    const aulasDoAluno = aulas.filter((aula) =>
      matricula ? aula.matriculaId === matricula.id : aula.alunoId === selecionado.chave,
    );
    const href = linkWhatsApp(
      selecionado.aluno?.whatsapp || selecionado.aluno?.phone,
      mensagemAulasAgendadas({
        alunoNome: selecionado.nome,
        aulas: selecionado.aulas,
        local: selecionado.aulas.find((aula) => aula.location)?.location,
        pacoteNome: matricula?.pacoteNome,
        resumo: resumoPacote({
          matricula,
          aulas: aulasDoAluno,
          agendadas: selecionado.aulas.length,
        }),
      }),
    );
    if (!href) {
      toast({
        variant: "destructive",
        title: "Aluno sem WhatsApp cadastrado",
        description: "Complete o telefone/WhatsApp do aluno para enviar os agendamentos.",
      });
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-medium text-petrol-700">Enviar todas as aulas agendadas</p>
        <p className="text-body-sm text-muted-foreground">
          Uma única mensagem no WhatsApp com data, horário, local, aulas agendadas e restantes. Cada aula dura 1 hora.
        </p>
      </div>
      {grupos.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">Nenhuma aula agendada.</p>
      ) : (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <MobileSelect
            value={selecionado?.chave || ""}
            onChange={(event) => setAlunoSelecionado(event.target.value)}
            aria-label="Aluno"
            className="sm:w-60"
          >
            {grupos.map((grupo) => (
              <option key={grupo.chave} value={grupo.chave}>
                {grupo.nome} · {grupo.aulas.length} aula{grupo.aulas.length === 1 ? "" : "s"}
              </option>
            ))}
          </MobileSelect>
          <Button onClick={enviar} variant="subtle" size="sm" className="w-full sm:w-auto">
            <MessageCircle className="h-4 w-4" />
            {selecionado && selecionado.aulas.length > 1
              ? `Enviar as ${selecionado.aulas.length} aulas`
              : "Enviar a aula"}
          </Button>
        </div>
      )}
    </div>
  );
}