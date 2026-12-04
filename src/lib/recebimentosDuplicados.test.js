import { describe, it, expect } from "vitest";
import { chaveRecebimento, dedupeRecebimentos, somarRecebimentos } from "./recebimentosDuplicados";

const BASE = {
  alunoId: "aluno-1",
  data: "2026-10-14",
  valor: 120,
  formaPagamento: "pix",
  status: "pago",
  created_date: "2026-10-14T10:00:00.000Z",
};

const comId = (id, extra = {}) => ({ id, ...BASE, ...extra });

describe("chaveRecebimento", () => {
  it("trata diferenças de caixa e espaços como o mesmo recebimento", () => {
    const a = chaveRecebimento({ ...BASE, formaPagamento: "PIX", status: "PAGO" });
    const b = chaveRecebimento({ ...BASE, formaPagamento: " pix ", status: "pago" });
    expect(a).toBe(b);
  });

  it("não confunde campos que contêm separadores", () => {
    const a = chaveRecebimento({ ...BASE, veiculoId: "a|b" });
    const b = chaveRecebimento({ ...BASE, veiculoId: "a" });
    expect(a).not.toBe(b);
  });

  it("isola o recebimento por veículo", () => {
    expect(chaveRecebimento({ ...BASE, veiculoId: "v1" })).not.toBe(chaveRecebimento({ ...BASE, veiculoId: "v2" }));
  });
});

describe("dedupeRecebimentos", () => {
  it("mantém apenas um representante para registros idênticos", () => {
    const resultado = dedupeRecebimentos([comId("rec-1"), comId("rec-2")]);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].id).toBe("rec-1");
  });

  it("preserva o registro mais antigo como representante, independente da ordem de leitura", () => {
    const antigo = comId("rec-antigo", { created_date: "2026-10-01T00:00:00.000Z" });
    const novo = comId("rec-novo", { created_date: "2026-10-20T00:00:00.000Z" });
    expect(dedupeRecebimentos([novo, antigo])[0].id).toBe("rec-antigo");
    expect(dedupeRecebimentos([antigo, novo])[0].id).toBe("rec-antigo");
  });

  it("não agrupa pagamentos legítimos distintos por valor", () => {
    const resultado = dedupeRecebimentos([comId("rec-1", { valor: 120 }), comId("rec-2", { valor: 150 })]);
    expect(resultado).toHaveLength(2);
    expect(somarRecebimentos(resultado)).toBe(270);
  });

  it("não agrupa recebimentos de veículos diferentes", () => {
    const resultado = dedupeRecebimentos([
      comId("rec-1", { veiculoId: "v1" }),
      comId("rec-2", { veiculoId: "v2" }),
    ]);
    expect(resultado).toHaveLength(2);
  });

  it("não agrupa recebimentos de aulas diferentes", () => {
    const resultado = dedupeRecebimentos([
      comId("rec-1", { aulaId: "aula-1" }),
      comId("rec-2", { aulaId: "aula-2" }),
    ]);
    expect(resultado).toHaveLength(2);
  });

  it("agrupa recebimentos da mesma aula", () => {
    expect(dedupeRecebimentos([comId("rec-1", { aulaId: "aula-1" }), comId("rec-2", { aulaId: "aula-1" })])).toHaveLength(1);
  });

  it("não agrupa recebimentos sem aula quando a referência difere", () => {
    const resultado = dedupeRecebimentos([
      comId("rec-1", { referencia: "Pacote de 10 aulas" }),
      comId("rec-2", { referencia: "Pacote de 15 aulas" }),
    ]);
    expect(resultado).toHaveLength(2);
  });

  it("não soma duas vezes um recebimento duplicado", () => {
    expect(somarRecebimentos([comId("rec-1"), comId("rec-2")])).toBe(120);
  });

  it("lida com lista vazia", () => {
    expect(dedupeRecebimentos([])).toEqual([]);
    expect(somarRecebimentos()).toBe(0);
  });
});