import { useMemo } from "react";
import MatriculaCard from "./MatriculaCard";
import { Button } from "@/components/ds/index";
import { Loader2, AlertCircle, GraduationCap, Plus } from "lucide-react";

/**
 * MatriculasPanel — lista as matrículas do aluno, cada uma com seu cartão
 * completo (pacote, progresso, saldo, exame, pagamentos e aulas). Novas
 * contratações são feitas apenas pelo fluxo único de Matrícula.
 * @param {{ aluno: any, dados: any, loading: boolean, onReload: () => any, onNavigate?: (secao: string) => any }} props
 */
export default function MatriculasPanel({ aluno, dados, loading, onReload, onNavigate }) {
  const { matriculas = [], aulas = [], recebimentos = [], contratos = [] } = dados || {};
  const abrirMatricula = () => onNavigate?.("matricula");

  const semVinculo = useMemo(
    () => ({
      contratos: contratos.filter((c) => !c.matricula_id).length,
      recebimentos: recebimentos.filter((r) => !r.matriculaId).length,
      aulas: aulas.filter((a) => !a.matriculaId).length,
    }),
    [contratos, recebimentos, aulas],
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-heading text-body font-semibold text-petrol-700">
          <GraduationCap className="h-4 w-4" strokeWidth={1.75} /> Matrículas do aluno
        </h3>
        <Button size="sm" variant="subtle" onClick={abrirMatricula}>
          <Plus className="h-4 w-4" /> Nova matrícula
        </Button>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 py-4 text-body-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando matrículas...
        </p>
      ) : matriculas.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-body-sm text-muted-foreground">
            Nenhuma matrícula registrada ainda. Cada contratação é uma matrícula com número próprio
            (ex.: DCL-2026-000001), pagamentos, aulas e contrato próprios.
          </p>
          <Button size="sm" variant="subtle" className="mt-3" onClick={abrirMatricula}>
            <Plus className="h-4 w-4" /> Registrar a primeira matrícula
          </Button>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {matriculas.map((m) => (
            <MatriculaCard
              key={m.id}
              aluno={aluno}
              matricula={m}
              aulas={aulas}
              contratos={contratos}
              onReload={onReload}
              onNovaMatricula={abrirMatricula}
            />
          ))}
        </ul>
      )}

      {(semVinculo.contratos > 0 || semVinculo.recebimentos > 0 || semVinculo.aulas > 0) && (
        <p className="mt-4 flex items-start gap-1.5 text-caption text-muted-foreground">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Histórico preservado: {semVinculo.contratos} contrato(s), {semVinculo.recebimentos} recibo(s) e{" "}
          {semVinculo.aulas} aula(s) registrados antes das matrículas seguem sem vínculo com uma matrícula específica
          e não entram nos saldos acima.
        </p>
      )}
    </section>
  );
}