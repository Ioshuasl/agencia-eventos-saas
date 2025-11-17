/**
 * Valida um número de CPF usando o algoritmo de dígitos verificadores.
 * @param cpf O CPF como string (pode conter pontuação).
 * @returns true se o CPF for válido, false caso contrário.
 */
export function validarCPF(cpf: string): boolean {
  if (typeof cpf !== 'string') return false;

  // Remove caracteres não numéricos (pontos e traço)
  const cpfLimpo = cpf.replace(/[^\d]/g, '');

  // 1. Verifica o tamanho
  if (cpfLimpo.length !== 11) return false;

  // 2. Verifica sequências inválidas (ex: "111.111.111-11")
  if (/^(\d)\1+$/.test(cpfLimpo)) return false;

  let soma = 0;
  let resto;

  // 3. Validação do primeiro dígito verificador
  for (let i = 1; i <= 9; i++) {
    soma += parseInt(cpfLimpo.substring(i - 1, i)) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpfLimpo.substring(9, 10))) return false;

  // 4. Validação do segundo dígito verificador
  soma = 0;
  for (let i = 1; i <= 10; i++) {
    soma += parseInt(cpfLimpo.substring(i - 1, i)) * (12 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpfLimpo.substring(10, 11))) return false;

  // Se passou por tudo, é válido
  return true;
}