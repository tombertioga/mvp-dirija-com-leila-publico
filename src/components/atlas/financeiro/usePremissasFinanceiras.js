import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { normalizarPremissas } from "@/lib/financeiroEmpresarial";

/**
 * Premissas editáveis da gestão financeira (PremissaFinanceira).
 * São valores de planejamento — nunca lançamentos reais.
 */
export function usePremissasFinanceiras() {
  const [registro, setRegistro] = useState(null);
  const [premissas, setPremissas] = useState(() => normalizarPremissas(null));
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        setError("");
        const lista = /** @type {any} */ (await base44.entities.PremissaFinanceira.list("-created_date", 5));
        const itens = Array.isArray(lista) ? lista : lista?.items || [];
        if (!ativo) return;
        setRegistro(itens[0] || null);
        setPremissas(normalizarPremissas(itens[0] || null));
      } catch {
        if (ativo) {
          setError("Não foi possível carregar as premissas financeiras.");
          setPremissas(normalizarPremissas(null));
        }
      } finally {
        if (ativo) setLoading(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const salvar = useCallback(
    async (dados) => {
      setSalvando(true);
      try {
        const limpos = normalizarPremissas(dados);
        const salvo = registro
          ? await base44.entities.PremissaFinanceira.update(registro.id, limpos)
          : await base44.entities.PremissaFinanceira.create(limpos);
        setRegistro(salvo);
        setPremissas(normalizarPremissas(salvo));
        return salvo;
      } finally {
        setSalvando(false);
      }
    },
    [registro],
  );

  return { registro, premissas, loading, error, salvando, salvar };
}