import { describe, expect, it } from "vitest";
import { agruparEtapas, calcularProgresso, encontrarProximaEtapa, encontrarProximoPasso, resolverStatusEtapa } from "./jornadaLogic";

const etapaTox = { codigo: "18" };
const dependenciaTox = {
  etapa_codigo: "18",
  etapa_dependencia_codigo: "16",
  tipo: "CONDICIONAL",
  condicao_campo: "data_inicio_processo",
  condicao_valor: "2026-06-17",
  ativo: true,
};

describe("regra condicional do exame toxicológico", () => {
  it("marca a etapa como não aplicável quando o processo começou antes de 17/06/2026", () => {
    const status = resolverStatusEtapa(
      etapaTox,
      undefined,
      [dependenciaTox],
      { "16": { status: "CONCLUIDA" } },
      { data_inicio_processo: "2026-06-16" }
    );

    expect(status).toBe("NAO_APLICAVEL");
  });

  it("mantém o exame aplicável para processos iniciados em 17/06/2026 ou depois", () => {
    const status = resolverStatusEtapa(
      etapaTox,
      undefined,
      [dependenciaTox],
      { "16": { status: "CONCLUIDA" } },
      { data_inicio_processo: "2026-06-17" }
    );

    expect(status).toBe("DISPONIVEL");
  });

  it("não libera automaticamente a dispensa quando a data de início é desconhecida", () => {
    const status = resolverStatusEtapa(
      etapaTox,
      undefined,
      [dependenciaTox],
      { "16": { status: "CONCLUIDA" } },
      { data_inicio_processo: null }
    );

    expect(status).toBe("DISPONIVEL");
  });

  it("libera a emissão da PPD quando o exame toxicológico não se aplica, mesmo com progresso ainda não iniciado", () => {
    const dependencias = [
      dependenciaTox,
      { etapa_codigo: "22", etapa_dependencia_codigo: "21", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "22", etapa_dependencia_codigo: "18", tipo: "OBRIGATORIA", ativo: true },
    ];
    const status = resolverStatusEtapa(
      { codigo: "22" },
      undefined,
      dependencias,
      {
        "18": { status: "NAO_INICIADA" },
        "21": { status: "CONCLUIDA" },
      },
      { data_inicio_processo: "2026-06-16" }
    );

    expect(status).toBe("DISPONIVEL");
  });

  it("mantém a emissão da PPD bloqueada quando o exame toxicológico é obrigatório e não foi concluído", () => {
    const dependencias = [
      dependenciaTox,
      { etapa_codigo: "22", etapa_dependencia_codigo: "21", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "22", etapa_dependencia_codigo: "18", tipo: "OBRIGATORIA", ativo: true },
    ];
    const status = resolverStatusEtapa(
      { codigo: "22" },
      undefined,
      dependencias,
      {
        "18": { status: "NAO_INICIADA" },
        "21": { status: "CONCLUIDA" },
      },
      { data_inicio_processo: "2026-06-17" }
    );

    expect(status).toBe("BLOQUEADA");
  });

  it("mantém a validação do curso visível quando a modalidade prática ainda é desconhecida e o curso foi concluído", () => {
    const status = resolverStatusEtapa(
      { codigo: "17" },
      { status: "NAO_INICIADA" },
      [{
        etapa_codigo: "17",
        etapa_dependencia_codigo: "16",
        tipo: "CONDICIONAL",
        condicao_campo: "forma_curso_pratico",
        condicao_valor: "INSTRUTOR_AUTONOMO",
        ativo: true,
      }],
      { "16": { status: "CONCLUIDA" } },
      { forma_curso_pratico: "NAO_DEFINIDO" }
    );

    expect(status).toBe("DISPONIVEL");
  });

  it("não libera a validação do curso antes da conclusão da etapa 16 quando a modalidade é desconhecida", () => {
    const status = resolverStatusEtapa(
      { codigo: "17" },
      { status: "NAO_INICIADA" },
      [{
        etapa_codigo: "17",
        etapa_dependencia_codigo: "16",
        tipo: "CONDICIONAL",
        condicao_campo: "forma_curso_pratico",
        condicao_valor: "INSTRUTOR_AUTONOMO",
        ativo: true,
      }],
      { "16": { status: "NAO_INICIADA" } },
      { forma_curso_pratico: "NAO_DEFINIDO" }
    );

    expect(status).toBe("BLOQUEADA");
  });

  it("mantém a validação teórica obrigatória quando a modalidade ainda não foi definida", () => {
    const dependencia = {
      etapa_codigo: "09",
      etapa_dependencia_codigo: "05",
      tipo: "CONDICIONAL",
      condicao_campo: "forma_curso_teorico",
      condicao_valor: "CNH_BRASIL",
      ativo: true,
    };
    const status = resolverStatusEtapa(
      { codigo: "09" },
      { status: "NAO_INICIADA" },
      [dependencia],
      { "05": { status: "CONCLUIDA" } },
      { forma_curso_teorico: "NAO_DEFINIDO" }
    );
    expect(status).toBe("DISPONIVEL");
  });

  it("dispensa a validação teórica quando o curso foi feito em autoescola", () => {
    const dependencia = {
      etapa_codigo: "09",
      etapa_dependencia_codigo: "05",
      tipo: "CONDICIONAL",
      condicao_campo: "forma_curso_teorico",
      condicao_valor: "CNH_BRASIL",
      ativo: true,
    };
    const status = resolverStatusEtapa(
      { codigo: "09" },
      { status: "NAO_INICIADA" },
      [dependencia],
      { "05": { status: "CONCLUIDA" } },
      { forma_curso_teorico: "AUTOESCOLA" }
    );
    expect(status).toBe("NAO_APLICAVEL");
  });

  it("não libera etapa em andamento antes de concluir as dependências", () => {
    const status = resolverStatusEtapa(
      { codigo: "12" },
      { status: "EM_ANDAMENTO" },
      [{ etapa_codigo: "12", etapa_dependencia_codigo: "11", tipo: "OBRIGATORIA", ativo: true }],
      { "11": { status: "NAO_INICIADA" } },
      {}
    );
    expect(status).toBe("BLOQUEADA");
  });

  it("não torna a taxa teórica não aplicável quando o curso foi feito em autoescola", () => {
    const deps = [
      { etapa_codigo: "10", etapa_dependencia_codigo: "05", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "10", etapa_dependencia_codigo: "06", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "10", etapa_dependencia_codigo: "07", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "10", etapa_dependencia_codigo: "08", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "10", etapa_dependencia_codigo: "09", tipo: "CONDICIONAL", condicao_campo: "forma_curso_teorico", condicao_valor: "CNH_BRASIL", ativo: true },
    ];
    const status = resolverStatusEtapa(
      { codigo: "10" },
      { status: "NAO_INICIADA" },
      deps,
      Object.fromEntries(["05", "06", "07", "08"].map((codigo) => [codigo, { status: "CONCLUIDA" }])),
      { forma_curso_teorico: "AUTOESCOLA" }
    );
    expect(status).toBe("DISPONIVEL");
  });

  it("não torna a prova teórica não aplicável quando a validação foi dispensada", () => {
    const deps = [
      { etapa_codigo: "12", etapa_dependencia_codigo: "10", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "12", etapa_dependencia_codigo: "11", tipo: "OBRIGATORIA", ativo: true },
      { etapa_codigo: "12", etapa_dependencia_codigo: "09", tipo: "CONDICIONAL", condicao_campo: "forma_curso_teorico", condicao_valor: "CNH_BRASIL", ativo: true },
    ];
    const status = resolverStatusEtapa(
      { codigo: "12" },
      { status: "NAO_INICIADA" },
      deps,
      { "10": { status: "CONCLUIDA" }, "11": { status: "CONCLUIDA" } },
      { forma_curso_teorico: "AUTOESCOLA" }
    );
    expect(status).toBe("DISPONIVEL");
  });

  it("pula as etapas condicionais não aplicáveis ao procurar a próxima etapa", () => {
    const etapas = [
      { codigo: "16", ordem: 16, obrigatoria: true },
      { codigo: "17", ordem: 17, obrigatoria: true },
      { codigo: "18", ordem: 18, obrigatoria: true },
      { codigo: "19", ordem: 19, obrigatoria: true },
    ];
    const dependencias = [
      { etapa_codigo: "17", etapa_dependencia_codigo: "16", tipo: "CONDICIONAL", condicao_campo: "forma_curso_pratico", condicao_valor: "INSTRUTOR_AUTONOMO", ativo: true },
      { etapa_codigo: "18", etapa_dependencia_codigo: "16", tipo: "CONDICIONAL", condicao_campo: "data_inicio_processo", condicao_valor: "2026-06-17", ativo: true },
      { etapa_codigo: "19", etapa_dependencia_codigo: "16", tipo: "OBRIGATORIA", ativo: true },
    ];
    const proxima = encontrarProximaEtapa(
      etapas,
      "16",
      { "16": { status: "CONCLUIDA" }, "17": { status: "NAO_INICIADA" }, "18": { status: "NAO_INICIADA" }, "19": { status: "NAO_INICIADA" } },
      dependencias,
      { forma_curso_pratico: "AUTOESCOLA", data_inicio_processo: "2026-06-16" }
    );
    expect(proxima.codigo).toBe("19");
  });

  it("não oferece a etapa física opcional como próximo passo obrigatório", () => {
    const etapas = [{ codigo: "23", ordem: 23, obrigatoria: true }, { codigo: "24", ordem: 24, obrigatoria: false }];
    const dependencias = [{ etapa_codigo: "24", etapa_dependencia_codigo: "22", tipo: "OBRIGATORIA", ativo: true }];
    const proximo = encontrarProximoPasso(etapas, { "23": { status: "CONCLUIDA" }, "24": { status: "NAO_INICIADA" } }, dependencias, {});
    expect(proximo).toBeNull();
  });

  it("separa a etapa física não concluída no grupo opcional", () => {
    const grupos = agruparEtapas(
      [{ codigo: "24", ordem: 24, obrigatoria: false }],
      { "24": { status: "NAO_INICIADA" } },
      [{ etapa_codigo: "24", etapa_dependencia_codigo: "22", tipo: "OBRIGATORIA", ativo: true }],
      { }
    );
    expect(grupos.opcionais).toHaveLength(1);
    expect(grupos.atual).toHaveLength(0);
  });

  it("exclui etapas opcionais e condicionais não aplicáveis do cálculo percentual", () => {
    const progressos = [
      { etapa_codigo: "01", status: "CONCLUIDA" },
      { etapa_codigo: "17", status: "NAO_INICIADA" },
      { etapa_codigo: "18", status: "NAO_INICIADA" },
      { etapa_codigo: "24", status: "NAO_INICIADA" },
    ];
    const etapas = [
      { codigo: "01", obrigatoria: true },
      { codigo: "17", obrigatoria: true },
      { codigo: "18", obrigatoria: true },
      { codigo: "24", obrigatoria: false },
    ];
    const dependencias = [
      { etapa_codigo: "17", etapa_dependencia_codigo: "16", tipo: "CONDICIONAL", condicao_campo: "forma_curso_pratico", condicao_valor: "INSTRUTOR_AUTONOMO", ativo: true },
      { etapa_codigo: "18", etapa_dependencia_codigo: "16", tipo: "CONDICIONAL", condicao_campo: "data_inicio_processo", condicao_valor: "2026-06-17", ativo: true },
    ];
    expect(calcularProgresso(progressos, etapas, dependencias, {
      forma_curso_pratico: "AUTOESCOLA",
      data_inicio_processo: "2026-06-16",
    })).toBe(100);
  });

  it("mantém a validação teórica aplicável para modalidades antigas/desconhecidas", () => {
    const dependencia = {
      etapa_codigo: "09",
      etapa_dependencia_codigo: "05",
      tipo: "CONDICIONAL",
      condicao_campo: "forma_curso_teorico",
      condicao_valor: "CNH_BRASIL",
      ativo: true,
    };
    expect(resolverStatusEtapa(
      { codigo: "09" },
      { status: "NAO_INICIADA" },
      [dependencia],
      { "05": { status: "CONCLUIDA" } },
      { forma_curso_teorico: "OUTRO" }
    )).toBe("DISPONIVEL");
  });

  it("não exige validação como etapa obrigatória para liberar o exame prático", () => {
    const status = resolverStatusEtapa(
      { codigo: "21" },
      { status: "NAO_INICIADA" },
      [{
        etapa_codigo: "21",
        etapa_dependencia_codigo: "17",
        tipo: "RECOMENDADA",
        condicao_campo: "forma_curso_pratico",
        condicao_valor: "INSTRUTOR_AUTONOMO",
        ativo: true,
      }],
      { "17": { status: "NAO_INICIADA" } },
      { forma_curso_pratico: "INSTRUTOR_AUTONOMO" }
    );

    expect(status).toBe("DISPONIVEL");
  });
});
