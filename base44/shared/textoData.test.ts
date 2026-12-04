import { describe, it, expect, vi } from 'vitest';
import { listarTodos } from './textoData';

describe('listarTodos — paginação Base44 por cursor', () => {
  it('combina páginas e envia o cursor retornado pela página anterior', async () => {
    const buscar = vi.fn()
      .mockResolvedValueOnce({ items: [{ id: '1' }, { id: '2' }], has_more: true, next_cursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [{ id: '3' }], has_more: false, next_cursor: null });

    await expect(listarTodos(buscar, { limit: 2 })).resolves.toEqual([
      { id: '1' }, { id: '2' }, { id: '3' },
    ]);
    expect(buscar).toHaveBeenNthCalledWith(1, { limit: 2 });
    expect(buscar).toHaveBeenNthCalledWith(2, { limit: 2, cursor: 'cursor-2' });
  });

  it('aceita histórico vazio ou uma única página', async () => {
    await expect(listarTodos(async () => ({
      items: [], has_more: false, next_cursor: null,
    }))).resolves.toEqual([]);
  });

  it('falha se a API indicar mais registros sem cursor', async () => {
    await expect(listarTodos(async () => ({
      items: [{ id: '1' }], has_more: true, next_cursor: null,
    }))).rejects.toThrow(/cursor ausente ou repetido/i);
  });

  it('interrompe cursores repetidos sem entrar em loop', async () => {
    const buscar = vi.fn()
      .mockResolvedValueOnce({ items: [{ id: '1' }], has_more: true, next_cursor: 'repetido' })
      .mockResolvedValueOnce({ items: [{ id: '2' }], has_more: true, next_cursor: 'repetido' });
    await expect(listarTodos(buscar)).rejects.toThrow(/cursor ausente ou repetido/i);
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('não aceita resposta em array ou sem metadados de paginação', async () => {
    await expect(listarTodos(async () => [{ id: '1' }])).rejects.toThrow(/resposta de paginação Base44 inválida/i);
    await expect(listarTodos(async () => ({ items: [] }))).rejects.toThrow(/resposta de paginação Base44 inválida/i);
  });

  it('falha se uma página exceder o limite solicitado', async () => {
    await expect(listarTodos(async () => ({
      items: [{ id: '1' }, { id: '2' }], has_more: false, next_cursor: null,
    }), { limit: 1 })).rejects.toThrow(/mais registros que o limite/i);
  });

  it('falha quando excede o limite de segurança de páginas', async () => {
    const buscar = vi.fn().mockResolvedValue({
      items: [{ id: '1' }], has_more: true, next_cursor: 'cursor-seguinte',
    });
    await expect(listarTodos(buscar, { maxPaginas: 1 })).rejects.toThrow(/limite de segurança de páginas/i);
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('propaga falhas da API sem transformar em resultado parcial', async () => {
    await expect(listarTodos(async () => { throw new Error('API indisponível'); }))
      .rejects.toThrow('API indisponível');
  });
});
