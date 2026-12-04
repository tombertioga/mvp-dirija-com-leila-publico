import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { fetchAllCursorPages } from "@/lib/cursorPagination";

/**
 * Hook genérico de CRUD para as entidades operacionais do Atlas.
 * Centraliza listagem, criação, edição e exclusão com estados de carga/erro.
 * A listagem usa paginação por cursor por padrão para não truncar históricos.
 *
 * IMPORTANTE: dependemos de `entityName` (string primitiva) e resolvemos a
 * entidade DENTRO das callbacks. Acessar `base44.entities[name]` no corpo do
 * hook retornaria uma referência nova a cada render (o SDK cria wrappers a
 * cada acesso), o que faria o useCallback/useEffect rodar em loop infinito.
 */
/** @param {string} entityName @param {{ sort?: string, limit?: number, cursorPagination?: boolean }} [options] */
export function useEntityCollection(entityName, { sort, limit, cursorPagination = true } = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const entity = base44.entities[entityName];
    if (!entity) {
      setError("Entidade não encontrada.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const records = /** @type {any} */ (cursorPagination
        ? await fetchAllCursorPages((cursor) =>
            entity.filter(
              {},
              { ...(sort ? { sort } : {}), limit: limit || 500, ...(cursor ? { cursor } : {}) },
            )
          )
        : await (sort ? entity.list(sort, limit) : entity.list()));
      setItems(Array.isArray(records) ? records : records?.data || []);
    } catch {
      setError("Não foi possível carregar os registros.");
    } finally {
      setLoading(false);
    }
  }, [entityName, sort, limit, cursorPagination]);

  useEffect(() => {
    load();
  }, [load]);

  // Registros criados em outra tela (ex.: contratação gerada pelo cadastro do aluno)
  // atualizam as listas abertas sem exigir recarregar a página.
  useEffect(() => {
    const handle = () => load();
    window.addEventListener(`atlas:${entityName}-alterados`, handle);
    return () => window.removeEventListener(`atlas:${entityName}-alterados`, handle);
  }, [entityName, load]);

  const create = async (data) => {
    const rec = await base44.entities[entityName].create(data);
    if (sort) {
      await load();
    } else {
      setItems((prev) => [rec, ...prev]);
    }
    return rec;
  };

  const update = async (id, data) => {
    const rec = await base44.entities[entityName].update(id, data);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...rec } : i)));
    return rec;
  };

  const remove = async (id) => {
    await base44.entities[entityName].delete(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  return { items, loading, error, reload: load, create, update, remove };
}