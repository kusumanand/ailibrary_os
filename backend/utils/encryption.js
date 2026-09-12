const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;

/**
 * Derives a 32-byte key from environment secret
 */
function getEncryptionKey() {
  const secret = process.env.ENCRYPTION_SECRET || process.env.JWT_SECRET || 'libraricore-enterprise-integration-master-secret-key-32b';
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Encrypts a plain text or object to an encoded string (iv:ciphertext:tag)
 */
function encrypt(data) {
  if (data === null || data === undefined) return null;
  const text = typeof data === 'object' ? JSON.stringify(data) : String(data);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${encrypted}:${tag.toString('hex')}`;
}

/**
 * Decrypts an encoded string back to plaintext / object
 */
function decrypt(encryptedString) {
  if (!encryptedString || typeof encryptedString !== 'string') return null;
  const parts = encryptedString.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format');
  }

  const [ivHex, encryptedHex, tagHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const key = getEncryptionKey();

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  try {
    return JSON.parse(decrypted);
  } catch {
    return decrypted;
  }
}

/**
 * Masks a secret string preserving only the last 4 characters
 * e.g. "sk-proj-12345678" -> "••••••••5678"
 */
function mask(str, visibleChars = 4) {
  if (!str || typeof str !== 'string') return '';
  const trimmed = str.trim();
  if (trimmed.length <= visibleChars) {
    return '••••'.slice(0, trimmed.length);
  }
  const suffix = trimmed.slice(-visibleChars);
  return `••••••••${suffix}`;
}

/**
 * Masks all sensitive fields in a credentials object
 */
function maskCredentialsObject(creds = {}) {
  if (!creds || typeof creds !== 'object') return {};
  const masked = {};
  for (const [key, value] of Object.entries(creds)) {
    if (value && typeof value === 'string') {
      masked[key] = mask(value);
    } else {
      masked[key] = value;
    }
  }
  return masked;
}

module.exports = {
  encrypt,
  decrypt,
  mask,
  maskCredentialsObject
};
