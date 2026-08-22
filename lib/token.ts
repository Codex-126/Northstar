import crypto from 'crypto';
const key = () => Buffer.from(process.env.GOOGLE_TOKEN_ENCRYPTION_KEY!, 'base64');
export function encrypt(value:string){ const iv=crypto.randomBytes(12); const cipher=crypto.createCipheriv('aes-256-gcm',key(),iv); return Buffer.concat([iv,cipher.update(value,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64'); }
