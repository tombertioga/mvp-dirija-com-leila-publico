import { base44 } from "@/api/base44Client";
import { normalizarTexto } from "./conteudoMetadata";

const BATCH_BUSCA = 100;

export async function buscarConteudos(termo, limite = 20) {
  const todos = await base44.entities.ConteudoCNH.filter(
    { publicado: true },
    "-data_atualizacao",
    BATCH_BUSCA
  );

  const termoNorm = normalizarTexto(termo);

  if (!termoNorm) {
    return todos
      .sort((a, b) => (a.ordem || 999) - (b.ordem || 999))
      .slice(0, limite);
  }

  const palavras = termoNorm.split(" ").filter((p) => p.length > 0);

  const comScore = todos.map((item) => {
    const titulo = normalizarTexto(item.titulo);
    const resumo = normalizarTexto(item.resumo);
    const conteudo = normalizarTexto(item.conteudo);
    const kws = (item.palavras_chave || []).map((k) => normalizarTexto(k));

    let score = 0;

    if (titulo === termoNorm) score += 100;
    else if (titulo.startsWith(termoNorm)) score += 80;
    else if (titulo.includes(termoNorm)) score += 60;
    else if (palavras.every((p) => titulo.includes(p))) score += 50;

    if (kws.some((k) => k === termoNorm || k.includes(termoNorm))) score += 40;
    if (palavras.some((p) => kws.some((k) => k.includes(p)))) score += 30;

    if (resumo.includes(termoNorm)) score += 20;
    if (conteudo.includes(termoNorm)) score += 10;

    if (score === 0 && palavras.every((p) => resumo.includes(p) || conteudo.includes(p))) {
      score += 5;
    }

    return { item, score };
  });

  return comScore
    .filter((r) => r.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.item.ordem || 999) - (b.item.ordem || 999);
    })
    .slice(0, limite)
    .map((r) => r.item);
}

export async function getConteudoBySlug(slug) {
  const res = await base44.entities.ConteudoCNH.filter(
    { slug, publicado: true },
    null,
    1
  );
  return res && res.length > 0 ? res[0] : null;
}

export async function getConteudosRelacionados(conteudo, limite = 6) {
  const todos = await base44.entities.ConteudoCNH.filter(
    { publicado: true },
    "-data_atualizacao",
    BATCH_BUSCA
  );

  const outros = todos.filter((c) => c.id !== conteudo.id);
  const kws1 = (conteudo.palavras_chave || []).map((k) => normalizarTexto(k));

  const comScore = outros.map((item) => {
    let score = 0;

    if (conteudo.etapa_id && item.etapa_id === conteudo.etapa_id) score += 100;
    if (conteudo.categoria_cnh && item.categoria_cnh === conteudo.categoria_cnh) score += 50;

    const kws2 = (item.palavras_chave || []).map((k) => normalizarTexto(k));
    const comum = kws1.filter((k) => kws2.includes(k));
    if (comum.length > 0) score += 30 * comum.length;

    if (conteudo.tipo === item.tipo) score += 10;

    return { item, score };
  });

  return comScore
    .filter((r) => r.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.item.ordem || 999) - (b.item.ordem || 999);
    })
    .slice(0, limite)
    .map((r) => r.item);
}