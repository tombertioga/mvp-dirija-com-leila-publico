/**
 * CPF do aluno: identidade pessoal, validada e única. O CPF nunca é usado
 * como número de matrícula — a matrícula tem numeração própria (DCL).
 */

export function normalizarCpf(valor: any): string {
  return String(valor || '').replace(/\D/g, '');
}

export function formatarCpf(valor: any): string {
  const digitos = normalizarCpf(valor);
  if (digitos.length === 11) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
  }
  return String(valor || '');
}

function digitoVerificador(parciais: number[]): number {
  let soma = 0;
  let peso = parciais.length + 1;
  for (const digito of parciais) {
    soma += digito * peso;
    peso -= 1;
  }
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

/** Valida o CPF pelos dígitos verificadores; recusa sequências repetidas. */
export function cpfValido(valor: any): boolean {
  const cpf = normalizarCpf(valor);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  const digitos = cpf.split('').map(Number);
  if (digitoVerificador(digitos.slice(0, 9)) !== digitos[9]) return false;
  if (digitoVerificador(digitos.slice(0, 10)) !== digitos[10]) return false;
  return true;
}