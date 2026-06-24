import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function getEncryptionKey(): Buffer {
  const secret =
    process.env.INTEGRACAO_ENCRYPTION_KEY?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    '';

  if (!secret) {
    throw new Error(
      'INTEGRACAO_ENCRYPTION_KEY ou JWT_SECRET deve estar definido para criptografar integrações',
    );
  }

  return createHash('sha256').update(secret).digest();
}

export function encryptIntegracaoValue(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString('base64url'),
    authTag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

export function decryptIntegracaoValue(payload: string): string {
  const [ivPart, authTagPart, encryptedPart] = payload.split('.');
  if (!ivPart || !authTagPart || !encryptedPart) {
    throw new Error('Valor criptografado inválido');
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(ivPart, 'base64url');
  const authTag = Buffer.from(authTagPart, 'base64url');
  const encrypted = Buffer.from(encryptedPart, 'base64url');

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

export const INTEGRACAO_VALOR_MASCARADO = '***';

const SENSITIVE_KEY_PATTERN =
  /(?:^|_)(api_key|secret|token|password|senha|private_key|client_secret)(?:$|_)/i;

export function isIntegracaoChaveSensivel(chave: string): boolean {
  return SENSITIVE_KEY_PATTERN.test(chave.trim());
}
