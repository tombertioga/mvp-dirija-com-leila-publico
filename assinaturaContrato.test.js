import { describe, expect, it } from 'vitest';
import { transicaoAssinatura } from './base44/shared/assinaturaContrato.ts';

const base = {
  id: 'contrato-1',
  aluno_nome: 'Maria da Silva',
  aluno_cpf: '123.456.789-00',
  status_contrato: 'pendente',
  status_assinatura: 'gerado',
  pdf_url: 'private://contrato-original.pdf',
  historico_assinatura: [],
};

describe('transicaoAssinatura', () => {
  it('impede envio quando o PDF original ainda não foi anexado', () => {
    expect(() => transicaoAssinatura({ ...base, pdf_url: '' }, 'enviar', {}, 'Leila'))
      .toThrow(/Gere e anexe o PDF original/);
  });

  it('registra envio e deriva o usuário do servidor', () => {
    const r = transicaoAssinatura(base, 'enviar', {}, 'Leila', '2026-12-04T12:00:00.000Z');
    expect(r.patch.status_assinatura).toBe('aguardando_assinatura');
    expect(r.patch.historico_assinatura[0].usuario).toBe('Leila');
  });

  it('torna envio repetido idempotente', () => {
    const r = transicaoAssinatura({ ...base, status_assinatura: 'aguardando_assinatura' }, 'enviar', {}, 'Leila');
    expect(r.idempotente).toBe(true);
    expect(r.patch).toBeNull();
  });

  it('impede substituir PDF depois de recebido', () => {
    expect(() => transicaoAssinatura({
      ...base, status_assinatura: 'assinado_recebido', pdf_assinado_url: 'private://pdf',
    }, 'anexar_pdf', { file_uri: 'private://novo', hash: 'a'.repeat(64) }, 'Leila')).toThrow(/só pode ser anexado/i);
  });

  it('preserva URI e hash do PDF assinado invalidado ao receber uma nova versão', () => {
    const r = transicaoAssinatura({
      ...base,
      status_assinatura: 'assinatura_invalida',
      pdf_assinado_url: 'private://pdf-assinado-antigo.pdf',
      hash_pdf_assinado: 'b'.repeat(64),
      historico_assinatura: [{ acao: 'invalidacao', usuario: 'Leila', data_hora: '2026-12-04T10:00:00.000Z' }],
    }, 'anexar_pdf', {
      file_uri: 'private://pdf-assinado-novo.pdf',
      hash: 'a'.repeat(64),
    }, 'Leila', '2026-12-04T12:00:00.000Z');
    expect(r.patch.pdf_assinado_url).toBe('private://pdf-assinado-novo.pdf');
    expect(r.patch.historico_assinatura).toHaveLength(3);
    expect(r.patch.historico_assinatura[1].acao).toBe('pdf_assinado_substituido');
    expect(r.patch.historico_assinatura[1].detalhe).toContain('private://pdf-assinado-antigo.pdf');
    expect(r.patch.historico_assinatura[1].detalhe).toContain('b'.repeat(64));
  });

  it('não permite reapresentar o mesmo PDF já invalidado', () => {
    expect(() => transicaoAssinatura({
      ...base,
      status_assinatura: 'assinatura_invalida',
      pdf_assinado_url: 'private://pdf-assinado-invalido.pdf',
    }, 'anexar_pdf', {
      file_uri: 'private://pdf-assinado-invalido.pdf',
      hash: 'a'.repeat(64),
    }, 'Leila')).toThrow(/já foi recebido e registrado como inválido/);
  });

  it('exige identidade correta no servidor para aceite eletrônico', () => {
    expect(() => transicaoAssinatura(base, 'aceite_eletronico', {
      nome: 'Outra Pessoa', cpf: '12345678900', file_uri: 'private://pdf', hash: 'a'.repeat(64),
    }, 'Leila')).toThrow(/não correspondem/i);
  });

  it('aceita identidade correta e grava ator de auditoria do servidor', () => {
    const r = transicaoAssinatura(base, 'aceite_eletronico', {
      nome: 'Maria da Silva', cpf: '12345678900', file_uri: 'private://pdf', hash: 'a'.repeat(64),
    }, 'Leila', '2026-12-04T12:00:00.000Z');
    expect(r.patch.status_assinatura).toBe('assinado_recebido');
    expect(r.patch.historico_assinatura[0].usuario).toBe('Leila');
    expect(r.patch.historico_assinatura[0].detalhe).not.toContain('12345678900');
  });

  it('preserva o PDF anterior ao substituir um aceite eletrônico invalidado', () => {
    const r = transicaoAssinatura({
      ...base,
      status_assinatura: 'assinatura_invalida',
      pdf_assinado_url: 'private://aceite-antigo.pdf',
      hash_pdf_assinado: 'c'.repeat(64),
      historico_assinatura: [{ acao: 'invalidacao', usuario: 'Leila', data_hora: '2026-12-04T10:00:00.000Z' }],
    }, 'aceite_eletronico', {
      nome: 'Maria da Silva',
      cpf: '12345678900',
      file_uri: 'private://aceite-novo.pdf',
      hash: 'd'.repeat(64),
    }, 'Leila', '2026-12-04T12:00:00.000Z');
    expect(r.patch.pdf_assinado_url).toBe('private://aceite-novo.pdf');
    expect(r.patch.historico_assinatura[1].acao).toBe('pdf_assinado_substituido');
    expect(r.patch.historico_assinatura[1].detalhe).toContain('private://aceite-antigo.pdf');
    expect(r.patch.historico_assinatura[1].detalhe).toContain('c'.repeat(64));
  });

  it('não permite cancelar contrato validado ou legado', () => {
    expect(() => transicaoAssinatura({
      ...base, status_assinatura: 'assinatura_validada', pdf_assinado_url: 'private://pdf',
    }, 'cancelar', {}, 'Leila')).toThrow(/não pode ser cancelado/i);
  });

  it('exige PDF recebido para validar', () => {
    expect(() => transicaoAssinatura(base, 'validar', {}, 'Leila')).toThrow(/exige um PDF/i);
  });

  it('preserva o PDF ao invalidar a assinatura', () => {
    const r = transicaoAssinatura({
      ...base, status_assinatura: 'assinado_recebido', pdf_assinado_url: 'private://pdf',
    }, 'invalidar', {}, 'Leila');
    expect(r.patch.status_assinatura).toBe('assinatura_invalida');
    expect(r.patch.pdf_assinado_url).toBeUndefined();
  });
});
