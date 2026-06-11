/** Remove caracteres não numéricos (CPF/CNPJ). */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Normaliza e-mail para busca (lowercase, trim). */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** Normaliza username para busca (lowercase, trim). */
export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function isCpfDigits(digits: string): boolean {
  return digits.length === 11;
}

export function isCnpjDigits(digits: string): boolean {
  return digits.length === 14;
}
