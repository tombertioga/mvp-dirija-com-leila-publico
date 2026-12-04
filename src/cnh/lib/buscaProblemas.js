import { base44 } from "@/api/base44Client";
import { normalizarTexto } from "./conteudoMetadata";

const BATCH_BUSCA = 100;

/**
 * Busca problemas publicados por termo.
 * Pesquisa em: titulo, resumo, solucao, passos, palavras_chave.
 */
export async function buscarProblemas(termo, limite = 20) {
  const todos = await base44.entities.ProblemaCNH.filter(
    { publicado: true },
    "-data_verificacao",
    BATCH_BUSCA
  );

  const termoNorm = normalizarTexto(termo);

  if (!termoNorm) {
    return todos.slice(0, limite);
  }

  const palavras = termoNorm.split(" ").filter((p) => p.length > 0);

  const comScore = todos.map((item) => {
    const titulo = normalizarTexto(item.titulo);
    const resumo = normalizarTexto(item.resumo);
    const solucao = normalizarTexto(item.solucao);
    const passos = normalizarTexto(item.passos);
    const kws = (item.palavras_chave || []).map((k) => normalizarTexto(k));

    let score = 0;

    if (titulo === termoNorm) score += 100;
    else if (titulo.startsWith(termoNorm)) score += 80;
    else if (titulo.includes(termoNorm)) score += 60;
    else if (palavras.every((p) => titulo.includes(p))) score += 50;

    if (kws.some((k) => k === termoNorm || k.includes(termoNorm))) score += 40;
    if (palavras.some((p) => kws.some((k) => k.includes(p)))) score += 30;

    if (resumo.includes(termoNorm)) score += 20;
    if (solucao.includes(termoNorm)) score += 15;
    if (passos.includes(termoNorm)) score += 10;

    if (score === 0 && palavras.every((p) => resumo.includes(p) || solucao.includes(p) || passos.includes(p))) {
      score += 5;
    }

    return { item, score };
  });

  return comScore
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limite)
    .map((r) => r.item);
}

/**
 * Busca um problema publicado por slug.
 */
export async function getProblemaBySlug(slug) {
  const res = await base44.entities.ProblemaCNH.filter(
    { slug, publicado: true },
    null,
    1
  );
  return res && res.length > 0 ? res[0] : null;
}

/**
 * Busca problemas relacionados usando etapa_id, categoria e palavras-chave.
 */
export async function getProblemasRelacionados(problema, limite = 6) {
  const todos = await base44.entities.ProblemaCNH.filter(
    { publicado: true },
    "-data_verificacao",
    BATCH_BUSCA
  );

  const outros = todos.filter((p) => p.id !== problema.id);
  const kws1 = (problema.palavras_chave || []).map((k) => normalizarTexto(k));

  const comScore = outros.map((item) => {
    let score = 0;

    if (problema.etapa_id && item.etapa_id === problema.etapa_id) score += 100;
    if (problema.categoria && item.categoria === problema.categoria) score += 50;

    const kws2 = (item.palavras_chave || []).map((k) => normalizarTexto(k));
    const comum = kws1.filter((k) => kws2.includes(k));
    if (comum.length > 0) score += 30 * comum.length;

    return { item, score };
  });

  return comScore
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limite)
    .map((r) => r.item);
}