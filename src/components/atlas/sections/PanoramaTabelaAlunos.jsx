import { Pill } from "../atlasPrimitives";

const fmtData = (v) => (v ? new Date(`${v}T12:00:00`).toLocaleDateString("pt-BR") : "—");

const RESULTADO = {
  passou: { label: "Aprovado", tone: "success" },
  reprovou: { label: "Reprovado", tone: "danger" },
  pendente: { label: "Aguardando", tone: "neutral" },
};

/**
 * Tabela de acompanhamento por aluno: aulas dadas, total contratado,
 * exame marcado e resultado. Só exibe o que recebe pronto do Panorama.
 */
export default function PanoramaTabelaAlunos({ linhas }) {
  if (!linhas.length) {
    return <p className="py-6 text-center text-body-sm text-muted-foreground">Nenhum aluno cadastrado ainda.</p>;
  }

  return (
    <div className="max-w-full overflow-x-auto overscroll-x-contain">
      <table className="w-full min-w-[46rem] text-left text-body-sm">
        <thead>
          <tr className="border-b border-border text-caption uppercase tracking-wide text-muted-foreground">
            <th className="pb-3 pr-4 font-medium">Aluno</th>
            <th className="pb-3 pr-4 font-medium">Aulas dadas</th>
            <th className="pb-3 pr-4 font-medium">Exame</th>
            <th className="pb-3 pr-4 font-medium">Resultado</th>
            <th className="pb-3 font-medium">Situação</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {linhas.map((l) => {
            const resultado = RESULTADO[l.resultado] || RESULTADO.pendente;
            return (
              <tr key={l.id}>
                <td className="py-3 pr-4">
                  <p className="font-medium text-foreground">{l.nome}</p>
                  <p className="text-caption text-muted-foreground">{l.modalidade || "—"}</p>
                </td>
                <td className="py-3 pr-4 tabular-nums text-foreground">
                  {l.dadas}/{l.total || "—"}
                </td>
                <td className="py-3 pr-4 text-muted-foreground">
                  {l.exames.length
                    ? l.exames.map((e) => `${fmtData(e.date)} ${e.time || ""}${e.categoria ? ` (${e.categoria})` : ""}`).join(" · ")
                    : "Não marcado"}
                </td>
                <td className="py-3 pr-4">
                  <Pill tone={resultado.tone}>{resultado.label}</Pill>
                </td>
                <td className="py-3">
                  <Pill tone={l.status === "ativo" ? "petrol" : "neutral"}>
                    {l.status === "ativo" ? "Ativo" : l.status === "concluido" ? "Concluído" : "Pausado"}
                  </Pill>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}