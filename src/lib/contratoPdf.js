import { jsPDF } from "jspdf";

/**
 * Geração do PDF do contrato de prestação de serviços de instrução de direção.
 *
 * Layout profissional: cabeçalho com logotipo, identificação das partes,
 * resumo do plano, condições financeiras, cláusulas e assinaturas. A paginação
 * mantém títulos junto aos respectivos textos e restaura estilos após quebras.
 *
 * O PDF é sempre gerado a partir do SNAPSHOT gravado em ContratoAluno —
 * alterações posteriores no cadastro não mudam o documento. Quando um aceite
 * eletrônico é registrado, o certificado de aceite aparece junto às assinaturas.
 */

const LOGO_URL =
  "https://base44.app/api/apps/6a760a88f1640a4816a1521f/files/mp/public/6a760a88f1640a4816a1521f/ab6a6eb96_logo-leila-fraleoni-contrato.png";
/** @type {[number, number, number]} */
const PETROL = [12, 72, 79];
/** @type {[number, number, number]} */
const PETROL_CLARO = [240, 245, 245];
/** @type {[number, number, number]} */
const OURO = [197, 163, 90];
/** @type {[number, number, number]} */
const OURO_CLARO = [250, 245, 232];
/** @type {[number, number, number]} */
const TEXTO = [43, 52, 56];
/** @type {[number, number, number]} */
const TEXTO_SUAVE = [107, 120, 125];
/** @type {[number, number, number]} */
const BORDA = [213, 222, 224];

const brl = (v) =>
  "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const dataExtenso = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "___ de ____________ de ______";
  return new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

/** Troca datas ISO (2026-11-30) por dd/mm/aaaa dentro de um texto. */
const dataBR = (texto) =>
  String(texto || "").replace(/(\d{4})-(\d{2})-(\d{2})/g, (_, a, m, d) => `${d}/${m}/${a}`);

const dataHoraCurta = (iso) => {
  try {
    return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso || "—";
  }
};

const FORMAS_LABEL = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Cartão de débito",
  credito: "Cartão de crédito",
  transferencia: "Transferência bancária",
  outro: "Outro",
};

const formaLabel = (codigo) =>
  FORMAS_LABEL[String(codigo || "").trim()] || (codigo ? String(codigo) : "A negociar entre as partes");

/** Exibe o CPF no formato padrão brasileiro (000.000.000-00). */
const cpfFormatado = (valor) => {
  const digitos = String(valor || "").replace(/\D/g, "");
  if (digitos.length === 11) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
  }
  return valor || "—";
};

/** Telefone brasileiro legível: 55 13 99999-9999 → (13) 99999-9999. */
const telefoneFormatado = (valor) => {
  let d = String(valor || "").replace(/\D/g, "");
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor || "—";
};

const MODALIDADE_LABEL = {
  CARRO: "Carro",
  MOTO: "Moto",
  CARRO_E_MOTO: "Carro e moto",
};

const CONDICAO_LABEL = {
  entrada_40: "Entrada de 40% e saldo no início das aulas",
  integral: "Pagamento integral",
  personalizado: "Condição combinada entre as partes",
};

async function carregarLogo() {
  try {
    const resposta = await fetch(LOGO_URL);
    if (!resposta.ok) return null;
    const blob = await resposta.blob();
    return await new Promise((resolve) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(leitor.result);
      leitor.onerror = () => resolve(null);
      leitor.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function gerarPdfContrato(contrato, { aceite = null } = {}) {
  const logo = await carregarLogo();
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentW = pageW - margin * 2;
  const limiteInferior = pageH - 20;
  const LH = 4.2; // altura de linha do texto corrido

  let logoProporcao = 1;
  if (logo) {
    try {
      const props = doc.getImageProperties(logo);
      logoProporcao = props.height / props.width;
    } catch {
      logoProporcao = 1;
    }
  }
  let logoLargura = 36;
  let logoAltura = logoLargura * logoProporcao;
  if (logoAltura > 17) {
    logoAltura = 17;
    logoLargura = logoAltura / logoProporcao;
  }
  const versao = Number(contrato.versao) || 1;

  // ---------- Cabeçalho compacto (todas as páginas) ----------
  const pintarCabecalho = () => {
    let logoOk = false;
    if (logo) {
      try {
        doc.addImage(logo, "PNG", margin, 7, logoLargura, logoAltura);
        logoOk = true;
      } catch {
        /* logo indisponível: segue com o nome da marca */
      }
    }
    if (!logoOk) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...PETROL);
      doc.text(contrato.contratada_nome_comercial || "DIRIJA COM LEILA", margin, 16);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXTO_SUAVE);
    doc.text("CONTRATO Nº", pageW - margin, 10, { align: "right" });
    doc.setFontSize(11);
    doc.setTextColor(...PETROL);
    doc.text(contrato.numero_contrato || "—", pageW - margin, 15.5, { align: "right" });
    if (contrato.numero_matricula) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...TEXTO_SUAVE);
      doc.text(`Matrícula ${contrato.numero_matricula}`, pageW - margin, 19.5, { align: "right" });
    }

    // Marca-d'água tipográfica discreta em todas as páginas, atrás do conteúdo.
    doc.setFont("helvetica", "bold");
    doc.setFontSize(34);
    doc.setTextColor(247, 249, 249);
    doc.text("DIRIJA COM LEILA", pageW / 2, pageH / 2, { align: "center", angle: 35 });

    const yLinha = 7 + logoAltura + 3;
    doc.setDrawColor(...PETROL);
    doc.setLineWidth(0.6);
    doc.line(margin, yLinha, pageW - margin, yLinha);
    doc.setDrawColor(...OURO);
    doc.setLineWidth(0.3);
    doc.line(margin, yLinha + 0.9, pageW - margin, yLinha + 0.9);
    return yLinha + 7;
  };

  let y = pintarCabecalho();

  const novaPagina = () => {
    doc.addPage();
    y = pintarCabecalho();
  };
  const garantir = (altura) => {
    if (y + altura > limiteInferior) novaPagina();
  };

  const titulo = (texto) => {
    garantir(14);
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...PETROL);
    doc.text(texto.toUpperCase(), margin, y);
    doc.setDrawColor(...OURO);
    doc.setLineWidth(0.5);
    doc.line(margin, y + 1.4, margin + 10, y + 1.4);
    y += 6;
  };

  const paragrafo = (texto, { recuo = 0, espaco = 3.2 } = {}) => {
    // novaPagina() pinta o cabeçalho e altera a fonte/cor; restaurar o estilo
    // do corpo depois da quebra evita texto branco e em tamanho de marca-d'água.
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const linhas = doc.splitTextToSize(texto, contentW - recuo);
    garantir(linhas.length * LH + espaco);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...TEXTO);
    doc.text(linhas, margin + recuo, y);
    y += linhas.length * LH + espaco;
  };

  const tituloComParagrafo = (textoTitulo, textoCorpo) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const linhas = doc.splitTextToSize(textoCorpo, contentW);
    const alturaNecessaria = 14 + linhas.length * LH + 2.2;
    if (y + alturaNecessaria > limiteInferior) novaPagina();
    titulo(textoTitulo);
    paragrafo(textoCorpo);
  };

  // ---------- Título do documento ----------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...PETROL);
  doc.text("CONTRATO DE PRESTAÇÃO DE SERVIÇOS", pageW / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXTO_SUAVE);
  doc.text("Aulas práticas de direção veicular · Lei nº 9.503/1997 (CTB) e Lei nº 8.078/1990 (CDC)", pageW / 2, y, {
    align: "center",
  });
  y += 4;

  // ---------- 1. Partes (lado a lado) ----------
  titulo("1. Das partes");
  const colW = (contentW - 4) / 2;
  const partes = [
    {
      papel: "CONTRATADA",
      nome: contrato.contratada_nome || "Instrutora de direção",
      sub: contrato.contratada_nome_comercial || "Dirija com Leila",
      cpf: cpfFormatado(contrato.contratada_cpf),
      tel: telefoneFormatado(contrato.contratada_telefone),
      end: contrato.contratada_endereco || "—",
      extras: [],
    },
    {
      papel: "CONTRATANTE",
      nome: contrato.aluno_nome || "Aluno identificado no registro de contratação",
      sub: "Aluno(a)",
      cpf: cpfFormatado(contrato.aluno_cpf),
      tel: telefoneFormatado(contrato.aluno_telefone),
      end: contrato.aluno_endereco || "—",
      extras: [
        contrato.aluno_email ? `E-mail: ${contrato.aluno_email}` : "",
        contrato.aluno_data_nascimento ? `Nascimento: ${dataBR(contrato.aluno_data_nascimento)}` : "",
        contrato.aluno_programa ? `Objetivo: ${contrato.aluno_programa}` : "",
      ].filter(Boolean),
    },
  ];
  doc.setFontSize(8.5);
  const enderecos = partes.map((p) => doc.splitTextToSize(p.end, colW - 9));
  const extrasLinhas = partes.map((p) => p.extras.flatMap((item) => doc.splitTextToSize(item, colW - 9)));
  const maxEnd = Math.max(...enderecos.map((e) => e.length));
  const maxExtras = Math.max(...extrasLinhas.map((e) => e.length));
  const alturaParte = 23 + maxEnd * 3.8 + maxExtras * 3.8 + 3;
  garantir(alturaParte + 4);
  partes.forEach((p, i) => {
    const x = margin + i * (colW + 4);
    doc.setFillColor(...PETROL_CLARO);
    doc.roundedRect(x, y, colW, alturaParte, 1.5, 1.5, "F");
    doc.setFillColor(...OURO);
    doc.rect(x, y, 1.1, alturaParte, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXTO_SUAVE);
    doc.text(p.papel, x + 5, y + 5);
    doc.setFontSize(9.5);
    doc.setTextColor(...PETROL);
    doc.text(doc.splitTextToSize(p.nome, colW - 9)[0], x + 5, y + 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...TEXTO_SUAVE);
    doc.text(p.sub, x + 5, y + 14);
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXTO);
    doc.text(`CPF ${p.cpf}   ·   Tel. ${p.tel}`, x + 5, y + 18.5);
    doc.text(enderecos[i], x + 5, y + 22.5);
    let extraY = y + 22.5 + enderecos[i].length * 3.8 + 1.5;
    extrasLinhas[i].forEach((linha) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...TEXTO_SUAVE);
      doc.text(linha, x + 5, extraY);
      extraY += 3.8;
    });
  });
  y += alturaParte + 3;

  // ---------- 2. Objeto ----------
  tituloComParagrafo("2. Do objeto", "Prestação de serviços de instrução de direção veicular, com aulas práticas de condução, conforme o plano contratado, ministradas pela CONTRATADA ao CONTRATANTE, observadas as normas do Código de Trânsito Brasileiro e a legislação aplicável.");

  // ---------- 3. Plano contratado (resumo em destaque + tabela) ----------
  titulo("3. Do plano contratado");
  const valorEntrada = Number(contrato.valor_entrada) || 0;
  const valorDesconto = Number(contrato.valor_desconto) || 0;
  const valorPago = Number(contrato.valor_pago) || 0;
  const valorTotal = Number(contrato.valor_total) || 0;
  const saldo = Math.max(0, valorTotal - valorPago);
  const validade = dataBR(contrato.prazo_validade) || "Prazo a combinar entre as partes";
  const formaPagamentoContrato =
    contrato.forma_pagamento && contrato.forma_pagamento !== "A negociar entre as partes"
      ? formaLabel(contrato.forma_pagamento)
      : "A combinar entre as partes";

  const destaques = [
    [`${Number(contrato.quantidade_aulas) || 0}`, "aulas contratadas"],
    [MODALIDADE_LABEL[contrato.modalidade] || "A combinar", "modalidade"],
    [brl(valorTotal), "valor contratado"],
    [brl(saldo), "saldo a pagar"],
  ];
  const wDest = (contentW - 3 * 3) / 4;
  garantir(18);
  destaques.forEach(([grande, pequeno], i) => {
    const x = margin + i * (wDest + 3);
    doc.setFillColor(...PETROL);
    doc.roundedRect(x, y, wDest, 14, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(grande, x + wDest / 2, y + 6.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...OURO);
    doc.text(pequeno.toUpperCase(), x + wDest / 2, y + 11, { align: "center" });
  });
  y += 17;

  // Tabela de 4 colunas (rótulo | valor | rótulo | valor).
  const linhasPlano = [
    ["Pacote / plano", contrato.plano_nome || "—", "Duração da aula", contrato.duracao_aula || "1 hora por aula"],
    ["Validade do plano", validade, "Dias das aulas", contrato.dias_aulas || "A combinar conforme agenda"],
    ["Horários", contrato.horarios_aulas || "A combinar conforme agenda", null, null],
  ];
  const labelW = 29;
  const valW = contentW / 2 - labelW - 2;
  linhasPlano.forEach((linha, i) => {
    doc.setFontSize(8.5);
    const v1 = doc.splitTextToSize(String(linha[1]), linha[2] ? valW : contentW - labelW - 4);
    const v2 = linha[2] ? doc.splitTextToSize(String(linha[3]), valW) : [];
    const h = Math.max(v1.length, v2.length) * 4.4 + 4;
    garantir(h);
    doc.setFontSize(8.5);
    if (i % 2 === 0) {
      doc.setFillColor(...PETROL_CLARO);
      doc.rect(margin, y, contentW, h, "F");
    }
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PETROL);
    doc.text(linha[0], margin + 2, y + 4.8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...TEXTO);
    doc.text(v1, margin + 2 + labelW, y + 4.8);
    if (linha[2]) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...PETROL);
      doc.text(linha[2], margin + contentW / 2 + 2, y + 4.8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...TEXTO);
      doc.text(v2, margin + contentW / 2 + 2 + labelW, y + 4.8);
    }
    doc.setDrawColor(...BORDA);
    doc.setLineWidth(0.2);
    doc.line(margin, y + h, pageW - margin, y + h);
    y += h;
  });
  y += 2;

  // ---------- 3.1 Cronograma das aulas ----------
  const aulasAgendadas = Array.isArray(contrato.aulas_agendadas)
    ? contrato.aulas_agendadas.filter(Boolean)
    : [];
  const aulasACombinar = Number(contrato.aulas_a_combinar) || 0;
  const totalAulas = Number(contrato.quantidade_aulas) || 0;
  garantir(12);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...PETROL);
  doc.text(`AULAS JÁ AGENDADAS: ${aulasAgendadas.length} de ${totalAulas}`, margin, y + 3.5);
  // O baseline do texto fica em y + 3.5; reservar uma linha completa antes
  // do próximo parágrafo para impedir colisão entre os dois textos.
  y += 9;
  if (aulasAgendadas.length === 0) {
    paragrafo("Nenhuma aula agendada até a emissão deste contrato.", { espaco: 1.6 });
  } else {
    paragrafo(aulasAgendadas.join("  ·  "), { espaco: 1.6 });
  }
  if (aulasACombinar > 0) {
    paragrafo(
      `${aulasACombinar === 1 ? "A aula restante será agendada" : `As ${aulasACombinar} aulas restantes serão agendadas`} individualmente, conforme disponibilidade e combinação entre as partes. ` +
        `A duração de cada aula será de ${contrato.duracao_aula || "1 hora"}. ` +
        "As datas e os horários somente serão considerados confirmados quando registrados na agenda da contratação.",
    );
  } else if (aulasAgendadas.length > 0) {
    paragrafo("Todas as aulas contratadas estão agendadas nas datas acima.");
  }

  // ---------- 4. Valor e condição de pagamento ----------
  titulo("4. Do valor e da condição de pagamento");
  const linhasValores = [
    ["Valor contratado", brl(valorTotal)],
    ...(valorDesconto > 0 ? [["Desconto concedido", `- ${brl(valorDesconto)}`]] : []),
    ["Forma de pagamento", formaPagamentoContrato],
    ["Condição de pagamento", CONDICAO_LABEL[contrato.condicao_pagamento] || CONDICAO_LABEL.personalizado],
    ...(valorEntrada > 0 ? [["Entrada / sinal acordado", brl(valorEntrada)]] : []),
    ["Já recebido pela contratada", brl(valorPago)],
    ["Saldo restante", brl(saldo)],
  ];
  garantir(linhasValores.length * 5.6 + 4);
  linhasValores.forEach(([rotulo, valor], i) => {
    const ultimo = i === linhasValores.length - 1;
    if (ultimo) {
      doc.setFillColor(...OURO_CLARO);
      doc.rect(margin, y, contentW, 5.6, "F");
    } else if (i % 2 === 0) {
      doc.setFillColor(...PETROL_CLARO);
      doc.rect(margin, y, contentW, 5.6, "F");
    }
    doc.setFont("helvetica", ultimo ? "bold" : "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXTO);
    doc.text(String(rotulo), margin + 2, y + 3.9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PETROL);
    doc.text(String(valor), pageW - margin - 2, y + 3.9, { align: "right" });
    y += 5.6;
  });
  doc.setDrawColor(...BORDA);
  doc.setLineWidth(0.2);
  doc.line(margin, y, pageW - margin, y);
  y += 3;

  const condicao = contrato.condicao_pagamento || "personalizado";
  const formaTexto =
    contrato.forma_pagamento && contrato.forma_pagamento !== "A negociar entre as partes"
      ? ` por meio de ${formaLabel(contrato.forma_pagamento)}`
      : "";
  const textoRecebimentos = valorPago > 0
    ? `Até a emissão deste documento, foram efetivamente recebidos ${brl(valorPago)}${formaTexto}.`
    : "Até a emissão deste documento, não há recebimentos registrados na matrícula.";
  const textoEntrada = valorEntrada > 0
    ? `Entrada/sinal acordado: ${brl(valorEntrada)}. `
    : "";
  if (condicao === "entrada_40") {
    paragrafo(
      `${contrato.condicoes_pagamento_descricao || "A entrada de 40% e o saldo deverão ser pagos conforme combinado entre as partes."} ${textoEntrada}${textoRecebimentos} Saldo devedor atual: ${brl(saldo)}.`,
    );
  } else if (condicao === "integral") {
    paragrafo(
      valorPago >= valorTotal && valorTotal > 0
        ? `O valor contratado foi integralmente recebido (${brl(valorPago)})${formaTexto}, conforme os recebimentos registrados na matrícula. Saldo devedor atual: ${brl(saldo)}.`
        : `O pagamento integral só será considerado quitado após o recebimento efetivo pela CONTRATADA. ${textoRecebimentos} Saldo devedor atual: ${brl(saldo)}.`,
    );
  } else {
    paragrafo(
      `${contrato.condicoes_pagamento_descricao || "As condições de pagamento serão aquelas expressamente combinadas entre as partes."} ${textoEntrada}${textoRecebimentos} Saldo devedor atual: ${brl(saldo)}.`,
    );
  }
  paragrafo(
    "Em caso de atraso no pagamento, novos agendamentos podem ser suspensos até a regularização, mediante aviso prévio ao CONTRATANTE. Este contrato não gera cobranças automáticas.",
  );

  // ---------- 5 a 12. Cláusulas ----------
  tituloComParagrafo("5. Da remarcação de aulas", "O CONTRATANTE poderá remarcar aulas com antecedência mínima de 24 (vinte e quatro) horas do horário marcado, sem custo adicional. Pedidos com antecedência menor, ou ausência de aviso, seguem a cláusula 6.");

  tituloComParagrafo("6. Das faltas e dos atrasos", "O CONTRATANTE deverá comunicar atrasos ou impossibilidade de comparecimento assim que possível. Atrasos podem reduzir o tempo efetivo da aula quando não houver possibilidade de extensão sem prejudicar os demais horários. A falta sem a antecedência mínima de 24 (vinte e quatro) horas poderá ser contabilizada como aula utilizada quando a reserva não puder ser reaproveitada, desde que a regra tenha sido previamente informada e observados os direitos do consumidor e situações justificadas. A CONTRATADA comunicará a ocorrência ao CONTRATANTE.");

  tituloComParagrafo("7. Do prazo de utilização das aulas", "As aulas deverão ser utilizadas até a data indicada no quadro do plano. Quando o quadro indicar prazo a combinar, as partes deverão definir e registrar por escrito a data limite antes do início das aulas. Os horários deverão ser combinados com antecedência, conforme a disponibilidade da agenda. Se houver impossibilidade de conclusão por motivo atribuível à CONTRATADA, o prazo será ajustado ou as aulas remanescentes serão tratadas conforme acordo entre as partes e legislação aplicável. A expiração do prazo não afasta direitos assegurados ao consumidor.");

  tituloComParagrafo("8. Do cancelamento e do reembolso", "Quando a contratação ocorrer fora do estabelecimento comercial, o CONTRATANTE poderá exercer o direito de arrependimento no prazo e nas condições previstos no art. 49 do Código de Defesa do Consumidor. Nas demais hipóteses, o cancelamento será tratado conforme a legislação aplicável e as condições efetivamente contratadas, com apuração transparente dos serviços prestados e dos valores pagos.");
  paragrafo(
    "Em caso de cancelamento pelo CONTRATANTE, será apresentado demonstrativo dos valores pagos, das aulas efetivamente ministradas e do saldo relativo aos serviços não prestados, observadas as regras legais aplicáveis. Se a CONTRATADA cancelar ou ficar impossibilitada de prestar o serviço, deverá oferecer remarcação sem custo ou restituição dos valores correspondentes às aulas não realizadas, conforme escolha e direitos do CONTRATANTE.",
  );

  garantir(14 + 4 * 8);
  titulo("9. Das obrigações da contratada");
  [
    "a) Ministrar as aulas com pontualidade, em veículo licenciado e em boas condições de uso e segurança;",
    "b) Tratar o CONTRATANTE com respeito e profissionalismo, respeitando seu ritmo de aprendizagem;",
    "c) Manter sigilo sobre os dados pessoais do CONTRATANTE (Lei nº 13.709/2018 — LGPD);",
    "d) Informar com clareza valores, prazos, remarcação e cancelamento, conforme o Código de Defesa do Consumidor.",
  ].forEach((t) => paragrafo(t, { espaco: 1 }));
  y += 1;

  garantir(14 + 4 * 8);
  titulo("10. Das obrigações do contratante");
  [
    "a) Comparecer pontualmente às aulas e remarcar com 24 (vinte e quatro) horas de antecedência, quando necessário;",
    "b) Pagar os valores nas condições da cláusula 4;",
    "c) Comportar-se de forma respeitosa e segura nas aulas, seguindo as orientações da instrutora;",
    "d) Informar previamente condições de saúde ou medicamentos que possam afetar a condução.",
  ].forEach((t) => paragrafo(t, { espaco: 1 }));
  y += 1;

  tituloComParagrafo(
    "11. Da assinatura, do aceite e da integridade do documento",
    "Este contrato pode ser assinado eletronicamente, no próprio arquivo PDF, pelo Assinador Digital do gov.br ou por assinatura manuscrita digitalizada. O aceite eletrônico, com identificação do CONTRATANTE, data e hora, comprova a concordância com todas as cláusulas. A assinatura fica registrada no PDF devolvido e guardado pela CONTRATADA. Alterações após a assinatura geram nova versão, preservando a anterior.",
  );

  tituloComParagrafo("12. Da documentação e das condições para as aulas", "O CONTRATANTE deverá apresentar e manter válidos os documentos e autorizações exigidos pela legislação e pela modalidade de treinamento, inclusive Licença de Aprendizagem ou documento equivalente quando aplicável. A CONTRATADA poderá adiar a aula, sem penalidade ao CONTRATANTE, enquanto faltar requisito legal ou documental indispensável à realização segura e regular da atividade. A regularidade documental será conferida antes da liberação das aulas.");

  tituloComParagrafo("13. Da segurança, do veículo e da condução", "As aulas serão realizadas no veículo previamente combinado, em condições adequadas de uso e segurança. O CONTRATANTE deverá seguir as orientações da instrutora, não poderá conduzir sob efeito de álcool, drogas ou substâncias que comprometam sua capacidade, e deverá informar qualquer condição que possa afetar a segurança. Ocorrências, danos ou acidentes serão apurados conforme as circunstâncias, a legislação e as coberturas aplicáveis, sem atribuição automática de responsabilidade a qualquer das partes.");

  tituloComParagrafo("14. Da aprendizagem e da ausência de garantia de aprovação", "A CONTRATADA compromete-se a ministrar as aulas com diligência e orientação técnica, respeitando o ritmo de aprendizagem do CONTRATANTE. O serviço não garante aprovação em exames, emissão de CNH ou resultado específico, pois dependem também do desempenho do candidato, dos critérios do órgão de trânsito e de fatores externos à atuação da instrutora.");

  tituloComParagrafo("15. Das disposições gerais, dados pessoais e foro", `Este contrato é regido pela legislação brasileira, em especial o Código Civil, o Código de Trânsito Brasileiro, o Código de Defesa do Consumidor e a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Os dados pessoais serão utilizados para execução do contrato, cumprimento de obrigações legais e exercício regular de direitos, com acesso restrito e medidas de segurança. Alterações só valem se acordadas por escrito. O CONTRATANTE declara que leu e compreendeu as cláusulas. Fica assegurado o foro legalmente competente, inclusive o do domicílio do consumidor quando aplicável.${contrato.observacoes ? ` Observações particulares: ${contrato.observacoes}` : ""}`);

  // ---------- Assinaturas (logo após as cláusulas) ----------
  garantir(aceite ? 74 : 46);
  y += 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...PETROL);
  doc.text("ASSINATURAS", pageW / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...TEXTO_SUAVE);
  doc.text(`Bertioga/SP, emitido em ${dataExtenso(contrato.data_emissao || contrato.data_contratacao)}`, pageW / 2, y, { align: "center" });
  y += 16;

  const larguraLinha = 70;
  const esquerdaX = margin + larguraLinha / 2;
  const direitaX = pageW - margin - larguraLinha / 2;
  doc.setDrawColor(...TEXTO);
  doc.setLineWidth(0.35);
  doc.line(esquerdaX - larguraLinha / 2, y, esquerdaX + larguraLinha / 2, y);
  doc.line(direitaX - larguraLinha / 2, y, direitaX + larguraLinha / 2, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...TEXTO);
  doc.text(contrato.contratada_nome || "Instrutora de direção", esquerdaX, y + 4.5, { align: "center" });
  doc.text(contrato.aluno_nome || "Contratante", direitaX, y + 4.5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXTO_SUAVE);
  doc.text(`CONTRATADA — ${contrato.contratada_nome_comercial || "Dirija com Leila"}`, esquerdaX, y + 8.5, { align: "center" });
  doc.text(`CPF ${cpfFormatado(contrato.contratada_cpf)}`, esquerdaX, y + 12, { align: "center" });
  doc.text("CONTRATANTE", direitaX, y + 8.5, { align: "center" });
  doc.text(`CPF ${cpfFormatado(contrato.aluno_cpf)}`, direitaX, y + 12, { align: "center" });
  y += 18;

  // ---------- Certificado de aceite eletrônico ----------
  if (aceite) {
    const linhasCertificado = [
      "ACEITE ELETRÔNICO REGISTRADO",
      `Contratante: ${aceite.nome}   ·   CPF: ${aceite.cpf}`,
      `Data e hora do aceite: ${dataHoraCurta(aceite.dataHora)}`,
      "O contratante declarou, por concordância expressa na tela de leitura, que leu e compreendeu todas as cláusulas deste contrato.",
    ];
    doc.setFontSize(8.5);
    const ultima = doc.splitTextToSize(linhasCertificado[3], contentW - 10);
    const alturaCertificado = 5.6 * 3 + ultima.length * 4 + 4;
    garantir(alturaCertificado + 2);
    doc.setFillColor(...PETROL_CLARO);
    doc.roundedRect(margin, y, contentW, alturaCertificado, 1.5, 1.5, "F");
    doc.setFillColor(...OURO);
    doc.rect(margin, y, 1.1, alturaCertificado, "F");
    let certY = y + 6;
    linhasCertificado.slice(0, 3).forEach((linha, indice) => {
      doc.setFont("helvetica", indice === 0 ? "bold" : "normal");
      doc.setFontSize(indice === 0 ? 9 : 8.5);
      doc.setTextColor(...(indice === 0 ? PETROL : TEXTO));
      doc.text(linha, margin + 5, certY);
      certY += 5.2;
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXTO);
    doc.text(ultima, margin + 5, certY);
  }

  // ---------- Rodapé com número do contrato e paginação ----------
  const totalPaginas = doc.getNumberOfPages();
  for (let i = 1; i <= totalPaginas; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BORDA);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 13, pageW - margin, pageH - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXTO_SUAVE);
    doc.text(
      `Contrato nº ${contrato.numero_contrato || "—"} — ${contrato.contratada_nome_comercial || "Dirija com Leila"}${versao > 1 ? ` · versão ${versao}` : ""}`,
      margin,
      pageH - 8.5,
    );
    doc.text(`Página ${i} de ${totalPaginas}`, pageW - margin, pageH - 8.5, { align: "right" });
  }

  return doc;
}

export async function gerarPdfBlob(contrato, opcoes = {}) {
  const doc = await gerarPdfContrato(contrato, opcoes);
  return doc.output("blob");
}