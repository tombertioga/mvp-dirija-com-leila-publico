import { describe, it, expect } from 'vitest';
import {
  encontrarDuplicata,
  mesmoRecebimento,
  vencedorDeterministico,
} from './recebimentoDuplicidade';

const BASE = {
  alunoId: 'aluno-1',
  data: '2026-10-21',
  valor: 100,
  formaPagamento: 'pix',
  veiculoId: 'veiculo-1',
  status: 'pago',
  aulaId: 'aula-1',
  created_date: '2026-10-21T12:00:00.000Z',
};

const rec = (id: string, extra: Record<string, unknown> = {}) => ({ id, ...BASE, ...extra });

describe('validação de duplicidade no backend', () => {
  it('detecta o mesmo recebimento vinculado à mesma aula', () => {
    expect(mesmoRecebimento(rec('a'), rec('b'))).toBe(true);
    expect(encontrarDuplicata(rec('novo'), [rec('existente')], null)?.id).toBe('existente');
  });

  it('permite pagamentos legítimos de valores ou formas diferentes', () => {
    expect(mesmoRecebimento(rec('a'), rec('b', { valor: 150 }))).toBe(false);
    expect(mesmoRecebimento(rec('a'), rec('b', { formaPagamento: 'dinheiro' }))).toBe(false);
  });

  it('isola pagamentos por veículo e aula', () => {
    expect(mesmoRecebimento(rec('a'), rec('b', { veiculoId: 'veiculo-2' }))).toBe(false);
    expect(mesmoRecebimento(rec('a'), rec('b', { aulaId: 'aula-2' }))).toBe(false);
  });

  it('permite referências diferentes quando não há aula específica', () => {
    const a = rec('a', { aulaId: undefined, referencia: 'Pacote 10 aulas' });
    const b = rec('b', { aulaId: undefined, referencia: 'Pacote 20 aulas' });
    expect(mesmoRecebimento(a, b)).toBe(false);
  });

  it('ignora o próprio registro durante edição', () => {
    expect(encontrarDuplicata(rec('a'), [rec('a')], 'a')).toBeNull();
    expect(encontrarDuplicata(rec('a'), [rec('a'), rec('b')], 'a')?.id).toBe('b');
  });

  it('escolhe o mesmo vencedor de forma determinística', () => {
    const antigo = rec('a', { created_date: '2026-10-21T10:00:00.000Z' });
    const novo = rec('b', { created_date: '2026-10-21T11:00:00.000Z' });
    expect(vencedorDeterministico([novo, antigo])?.id).toBe('a');
    expect(vencedorDeterministico([antigo, novo])?.id).toBe('a');
  });
});
