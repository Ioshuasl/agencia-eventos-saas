// src/functions/validarCNPJ.ts

/**
 * Valida um número de CNPJ usando o algoritmo de dígitos verificadores.
 * @param cnpj O CNPJ como string (pode conter pontuação).
 * @returns true se o CNPJ for válido, false caso contrário.
 */
export function validarCNPJ(cnpj: string): boolean {
  if (typeof cnpj !== 'string') return false;

  // Remove caracteres não numéricos (pontos, traço, barra)
  const cnpjLimpo = cnpj.replace(/[^\d]/g, '');

  // 1. Verifica o tamanho
  if (cnpjLimpo.length !== 14) return false;

  // 2. Elimina CNPJs inválidos conhecidos (sequências)
  // Ex: "00.000.000/0000-00" ou "11.111.111/1111-11"
  if (/^(\d)\1+$/.test(cnpjLimpo)) return false;

  let tamanho = cnpjLimpo.length - 2;
  let numeros = cnpjLimpo.substring(0, tamanho);
  const digitos = cnpjLimpo.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;

  // 3. Validação do primeiro dígito verificador
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }
  
  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0), 10)) return false;

  // 4. Validação do segundo dígito verificador
  tamanho = tamanho + 1;
  numeros = cnpjLimpo.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;
  
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }
  
  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(1), 10)) return false;

  // Se passou por tudo, é válido
  return true;
}