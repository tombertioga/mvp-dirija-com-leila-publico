import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

async function consultarResumo(matriculaId) {
  const resposta = await base44.functions.invoke("consultarResumoFinanceiroMatricula", { matriculaId });
  const data = resposta?.data ?? resposta;
  if (data?.error || !data?.ok || data?.resumo?.matriculaId !== matriculaId) {
    throw new Error(data?.error || "Não foi possível confirmar o resumo financeiro desta matrícula.");
  }
  return data.resumo;
}

/**
 * Busca o resumo financeiro oficial calculado no backend.
 * Nunca substitui falha de consulta por um saldo local parcial.
 */
export function useResumoFinanceiroMatricula(matriculaId) {
  const [resumo, setResumo] = useState(null);
  const [loading, setLoading] = useState(Boolean(matriculaId));
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!matriculaId) {
      setResumo(null);
      setError("");
      setLoading(false);
      return null;
    }
    setLoading(true);
    setError("");
    try {
      const atual = await consultarResumo(matriculaId);
      setResumo(atual);
      return atual;
    } catch (erro) {
      setResumo(null);
      setError(erro?.response?.data?.error || erro?.message || "Falha ao consultar o financeiro da matrícula.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [matriculaId]);

  useEffect(() => {
    let ativo = true;
    if (!matriculaId) {
      setResumo(null);
      setError("");
      setLoading(false);
      return undefined;
    }
    setResumo(null);
    setLoading(true);
    setError("");
    consultarResumo(matriculaId).then((atual) => {
      if (ativo) setResumo(atual);
    }).catch((erro) => {
      if (ativo) {
        setResumo(null);
        setError(erro?.response?.data?.error || erro?.message || "Falha ao consultar o financeiro da matrícula.");
      }
    }).finally(() => {
      if (ativo) setLoading(false);
    });
    return () => { ativo = false; };
  }, [matriculaId]);

  const resumoAtual = resumo?.matriculaId === matriculaId ? resumo : null;
  return { resumo: resumoAtual, loading, error, reload };
}
