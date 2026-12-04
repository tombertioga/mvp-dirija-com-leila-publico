// Configuração de preços das aulas de direção.
// Regra: quanto mais aulas, menor o preço por aula.
// Aulas extras herdam o valor/aula do melhor pacote aplicável.

export const PRICING = {
  single: { rate: 130, label: "Aula avulsa" },
  packages: [
    { count: 4, price: 440, rate: 110, label: "Pacote de 4 aulas" },
    { count: 2, price: 240, rate: 120, label: "Pacote de 2 aulas" },
  ],
};

export function calculatePrice(lessons) {
  if (lessons <= 0) return { total: 0, breakdown: [], perLesson: 0 };

  const { single, packages } = PRICING;
  const [pkg4, pkg2] = packages;

  let remaining = lessons;
  let total = 0;
  let bestRate = single.rate;
  const breakdown = [];

  while (remaining >= pkg4.count) {
    total += pkg4.price;
    remaining -= pkg4.count;
    bestRate = pkg4.rate;
    breakdown.push({ label: pkg4.label, amount: pkg4.price });
  }

  while (remaining >= pkg2.count) {
    if (pkg2.price < pkg2.count * bestRate) {
      total += pkg2.price;
      remaining -= pkg2.count;
      if (bestRate === single.rate) bestRate = pkg2.rate;
      breakdown.push({ label: pkg2.label, amount: pkg2.price });
    } else {
      break;
    }
  }

  if (remaining > 0) {
    const extraTotal = remaining * bestRate;
    total += extraTotal;
    if (breakdown.length === 0) {
      breakdown.push({ label: single.label, amount: extraTotal });
    } else {
      breakdown.push({
        label: `${remaining} aula${remaining > 1 ? "s" : ""} avulsa${remaining > 1 ? "s" : ""} (${bestRate}/aula)`,
        amount: extraTotal,
      });
    }
  }

  return {
    total,
    breakdown,
    perLesson: Math.round(total / lessons),
  };
}

export function formatBRL(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}