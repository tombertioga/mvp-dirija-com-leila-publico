import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { fetchAllCursorPages } from "@/lib/cursorPagination";
import { Users, CalendarCheck, ClipboardCheck, GraduationCap, Loader2 } from "lucide-react";
import { AtlasStat, AtlasCard } from "../atlasPrimitives";
import PanoramaTabelaAlunos from "./PanoramaTabelaAlunos";

const hojeISO = () => new Date().toLocaleDateString("sv-SE");
const fmtData = (v) => (v ? new Date(`${v}T12:00:00`).toLocaleDateString("pt-BR") : "—");
const carregar = async (entidade, ordenacao) =>
  fetchAllCursorPages((cursor) =>
    base44.entities[entidade].filter(
      {},
      { sort: ordenacao, limit: 500, ...(cursor ? { cursor } : {}) },
    ),
  );

/**
 * Visão Geral — os números que a Leila acompanha: alunos, aulas dadas,
 * exames marcados e resultado dos exames, tudo a partir dos registros reais.
 */
export default function Panorama() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [alunos, matriculas, aulas] = await Promise.all([
          carregar("Aluno", "name"),
          carregar("Matricula", "-created_date"),
          carregar("Aula", "-date"),
        ]);
        if (ativo) setDados({ alunos, matriculas, aulas });
      } catch {
        if (ativo) setErro("Não foi possível carregar os números. Atualize a página e tente novamente.");
      }
    })();
    return () => { ativo = false; };
  }, []);

  if (erro) {
    return <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-8 text-center text-body-sm text-destructive">{erro}</div>;
  }

  if (!dados) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-petrol-700" />
      </div>
    );
  }

  const hoje = hojeISO();
  const { alunos, matriculas } = dados;
  const aulas = dados.aulas.filter((a) => a.status !== "cancelada");
  const semExameTipo = (a) => a.type !== "Exame Prático";

  const aulasDadas = aulas.filter((a) => a.status === "concluida" && semExameTipo(a)).length;
  const aulasAgendadas = aulas.filter(
    (a) => ["pendente", "confirmada"].includes(a.status) && String(a.date || "") >= hoje && semExameTipo(a),
  ).length;

  const exames = aulas.filter((a) => a.type === "Exame Prático");
  const examesFuturos = exames.filter((e) => String(e.date || "") >= hoje);
  const examesPassados = exames.filter((e) => String(e.date || "") < hoje);

  const aprovados = matriculas.filter((m) => m.resultadoExame === "passou").length;
  const reprovados = matriculas.filter((m) => m.resultadoExame === "reprovou").length;
  const aguardando = matriculas.filter((m) => m.resultadoExame !== "passou" && m.resultadoExame !== "reprovou").length;

  const alunosMarcados = new Set(examesFuturos.map((e) => e.alunoId).filter(Boolean));
  const alunosComExame = alunos.filter((a) => alunosMarcados.has(a.id));
  const alunosSemExame = alunos.filter((a) => !alunosMarcados.has(a.id));

  const linhas = alunos.map((aluno) => {
    const doAluno = matriculas.filter((m) => m.alunoId === aluno.id);
    const ativa = doAluno.find((m) => m.status === "ATIVA") || doAluno[0];
    const aulasDoAluno = aulas.filter((a) => a.alunoId === aluno.id);
    return {
      id: aluno.id,
      nome: aluno.name || "Aluno sem nome",
      status: aluno.status || "ativo",
      modalidade: ativa?.modalidade || aluno.tipoVeiculo || "—",
      dadas: aulasDoAluno.filter((a) => a.status === "concluida" && semExameTipo(a)).length,
      total: doAluno.reduce((soma, m) => soma + (Number(m.quantidadeAulas) || 0), 0),
      exames: exames.filter((e) => e.alunoId === aluno.id).sort((a, b) => String(a.date).localeCompare(String(b.date))),
      resultado: ativa?.resultadoExame || aluno.examResult || "pendente",
    };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <AtlasStat label="Alunos" value={String(alunos.length)} hint={`${alunos.filter((a) => a.status === "ativo").length} ativos · ${matriculas.filter((m) => m.status === "ATIVA").length} matrículas ativas`} icon={Users} />
        <AtlasStat label="Aulas dadas" value={String(aulasDadas)} hint="Aulas de direção concluídas" icon={GraduationCap} />
        <AtlasStat label="Aulas agendadas" value={String(aulasAgendadas)} hint="De hoje em diante, sem contar exames" icon={CalendarCheck} />
        <AtlasStat label="Alunos com exame marcado" value={String(alunosComExame.length)} hint={`${examesFuturos.length} exame(s) na agenda`} icon={ClipboardCheck} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <AtlasCard title="Resultado dos exames">
          <div className="grid grid-cols-3 gap-3 py-1">
            <div>
              <p className="text-caption text-muted-foreground">Aprovados</p>
              <p className="mt-1 font-heading text-h4 font-semibold text-success-700">{aprovados}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Reprovados</p>
              <p className="mt-1 font-heading text-h4 font-semibold text-destructive">{reprovados}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Aguardando</p>
              <p className="mt-1 font-heading text-h4 font-semibold text-petrol-700">{aguardando}</p>
            </div>
          </div>
          <p className="mt-3 text-caption text-muted-foreground">
            O resultado é registrado na ficha da matrícula, no bloco do exame prático.
          </p>
        </AtlasCard>

        <AtlasCard title="Marcados para exame">
          {alunosComExame.length === 0 ? (
            <p className="py-3 text-body-sm text-muted-foreground">Nenhum aluno com exame marcado.</p>
          ) : (
            <ul className="divide-y divide-border">
              {alunosComExame.map((aluno) => {
                const examesDoAluno = examesFuturos.filter((e) => e.alunoId === aluno.id).sort((a, b) => String(a.date).localeCompare(String(b.date)));
                return (
                  <li key={aluno.id} className="py-2.5">
                    <p className="text-body-sm font-medium text-foreground">{aluno.name}</p>
                    <p className="text-caption text-muted-foreground">
                      {examesDoAluno.map((e) => `${fmtData(e.date)} ${e.time || ""}${e.categoria ? ` · cat. ${e.categoria}` : ""}`).join(" | ")}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </AtlasCard>

        <AtlasCard title="Sem exame marcado">
          {alunosSemExame.length === 0 ? (
            <p className="py-3 text-body-sm text-muted-foreground">Todos os alunos têm exame marcado.</p>
          ) : (
            <ul className="divide-y divide-border">
              {alunosSemExame.map((aluno) => {
                const passado = examesPassados.find((e) => e.alunoId === aluno.id);
                return (
                  <li key={aluno.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <p className="text-body-sm text-foreground">{aluno.name}</p>
                    <span className="text-caption text-muted-foreground">
                      {passado ? `exame foi em ${fmtData(passado.date)}` : "sem data"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </AtlasCard>
      </div>

      <AtlasCard title="Alunos em detalhe">
        <PanoramaTabelaAlunos linhas={linhas} />
      </AtlasCard>
    </div>
  );
}