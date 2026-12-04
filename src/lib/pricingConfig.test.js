import { describe, it, expect } from "vitest";
import { calculatePrice, formatBRL, PRICING } from "@/components/leila/pricingConfig";

describe("calculatePrice — casos básicos", () => {
  it("retorna zero para nenhuma aula", () => {
    const r = calculatePrice(0);
    expect(r.total).toBe(0);
    expect(r.breakdown).toEqual([]);
    expect(r.perLesson).toBe(0);
  });

  it("retorna zero para valor negativo", () => {
    const r = calculatePrice(-1);
    expect(r.total).toBe(0);
    expect(r.breakdown).toEqual([]);
    expect(r.perLesson).toBe(0);
  });

  it("1 aula avulsa usa taxa single", () => {
    const r = calculatePrice(1);
    expect(r.total).toBe(PRICING.single.rate);
    expect(r.perLesson).toBe(PRICING.single.rate);
    expect(r.breakdown).toHaveLength(1);
    expect(r.breakdown[0].amount).toBe(PRICING.single.rate);
  });
});

describe("calculatePrice — pacotes", () => {
  it("pacote de 2 aplica desconto sobre avulsa", () => {
    const r = calculatePrice(2);
    const pkg2 = PRICING.packages.find((p) => p.count === 2);
    expect(r.total).toBe(pkg2.price);
    expect(r.perLesson).toBe(Math.round(pkg2.price / 2));
  });

  it("pacote de 4 aplica o melhor desconto", () => {
    const r = calculatePrice(4);
    const pkg4 = PRICING.packages.find((p) => p.count === 4);
    expect(r.total).toBe(pkg4.price);
    expect(r.perLesson).toBe(Math.round(pkg4.price / 4));
  });

  it("8 aulas = dois pacotes de 4", () => {
    const r = calculatePrice(8);
    const pkg4 = PRICING.packages.find((p) => p.count === 4);
    expect(r.total).toBe(pkg4.price * 2);
  });

  it("6 aulas = pacote de 4 + 2 extras ao melhor rate (110)", () => {
    const r = calculatePrice(6);
    const pkg4 = PRICING.packages.find((p) => p.count === 4);
    // Após o pacote de 4 (rate 110), 2 extras a 110 (220) saem mais barato
    // que o pacote de 2 (240) — o algoritmo escolhe o menor preço.
    expect(r.total).toBe(pkg4.price + 2 * pkg4.rate);
    expect(r.total).toBe(660);
  });
});

describe("calculatePrice — aulas extras", () => {
  it("5 aulas = pacote de 4 + 1 extra herdando taxa do pacote", () => {
    const r = calculatePrice(5);
    const pkg4 = PRICING.packages.find((p) => p.count === 4);
    expect(r.total).toBe(pkg4.price + pkg4.rate);
    expect(r.breakdown).toHaveLength(2);
  });

  it("3 aulas = pacote de 2 + 1 extra", () => {
    const r = calculatePrice(3);
    const pkg2 = PRICING.packages.find((p) => p.count === 2);
    expect(r.total).toBe(pkg2.price + pkg2.rate);
  });

  it("breakdown soma exatamente o total", () => {
    for (let n = 1; n <= 20; n++) {
      const r = calculatePrice(n);
      const sum = r.breakdown.reduce((acc, b) => acc + b.amount, 0);
      expect(sum).toBe(r.total);
    }
  });
});

describe("calculatePrice — consistência de arredondamento", () => {
  it("perLesson nunca excede a taxa single", () => {
    for (let n = 1; n <= 20; n++) {
      const r = calculatePrice(n);
      expect(r.perLesson).toBeLessThanOrEqual(PRICING.single.rate);
    }
  });

  it("perLesson é inteiro (Math.round)", () => {
    for (let n = 1; n <= 20; n++) {
      const r = calculatePrice(n);
      expect(Number.isInteger(r.perLesson)).toBe(true);
    }
  });
});

describe("formatBRL", () => {
  // toLocaleString("pt-BR") usa espaco nao-quebravel (U+00A0) entre "R$" e o valor;
  // usamos regex com \s para aceitar qualquer espaco.

  it("formata valor inteiro", () => {
    expect(formatBRL(130)).toMatch(/^R\$\s*130,00$/);
  });

  it("formata valor decimal", () => {
    expect(formatBRL(1882.90)).toMatch(/^R\$\s*1\.882,90$/);
  });

  it("formata zero", () => {
    expect(formatBRL(0)).toMatch(/^R\$\s*0,00$/);
  });

  it("formata valor negativo", () => {
    expect(formatBRL(-117.10)).toMatch(/^-R\$\s*117,10$/);
  });

  it("arredonda para 2 casas decimais", () => {
    expect(formatBRL(99.999)).toMatch(/^R\$\s*100,00$/);
  });

  it("sempre retorna string com simbolo de moeda", () => {
    expect(typeof formatBRL(50)).toBe("string");
    expect(formatBRL(50)).toContain("R$");
  });
});