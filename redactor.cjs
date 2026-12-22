'use strict'
// Adapted from the source credited below. See THIRD_PARTY.md for redistribution status.
// h104651/chatgpt-control-antigravity, bridge/src/redactor.ts
const path=require('node:path')

// Sensitive file name patterns (case-insensitive)
const SENSITIVE_FILE_NAMES = [
  'key.properties',
  'id_rsa',
  'id_ed25519',
  'credentials.json'
];

// Wildcard extension patterns
const SENSITIVE_EXTENSIONS = [
  '.pem',
  '.key',
  '.p12',
  '.pfx',
  '.jks',
  '.keystore'
];

/**
 * Checks whether a given file path is on the sensitive denylist.
 */
function isSensitiveFile(filePath, customDenylist = []) {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const baseName = path.basename(normalized);

  // Check custom denylist first
  for (const pattern of customDenylist) {
    const normPattern = pattern.replace(/\\/g, '/').toLowerCase();
    if (normalized.endsWith(normPattern) || baseName === normPattern) {
      return true;
    }
  }

  // Check explicit filenames
  if (SENSITIVE_FILE_NAMES.includes(baseName)) {
    return true;
  }

  // Check exact .env or .env.xxx
  if (baseName === '.env' || baseName.startsWith('.env.')) {
    return true;
  }

  // Check service-account*.json
  if (baseName.startsWith('service-account') && baseName.endsWith('.json')) {
    return true;
  }

  // Check extensions
  for (const ext of SENSITIVE_EXTENSIONS) {
    if (baseName.endsWith(ext)) {
      return true;
    }
  }

  return false;
}

/**
 * Performs best-effort secret redaction on console logs or text diffs.
 */
function redactText(text) {
  if (!text) return '';

  let redacted = text;

  // 1. Redact PEM Private Key blocks
  const pemRegex = /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi;
  redacted = redacted.replace(pemRegex, '[REDACTED: PRIVATE KEY BLOCK]');

  // 2. Redact common API Key / Secret assignments (e.g. key=xyz, token=abc)
  const credentialRegex = /(api[_-]?key|secret|password|passwd|token|auth|credential|private[_-]?key)\s*[:=]\s*["']?([a-zA-Z0-9_\-\.\~\+\/]{8,})["']?/gi;
  redacted = redacted.replace(credentialRegex, (match, param, val) => {
    return `${param}: [REDACTED: ${param.toUpperCase()}]`;
  });

  // 3. Redact Bearer authorization headers
  const bearerRegex = /bearer\s+([a-zA-Z0-9_\-\.\~\+\/]{10,})/gi;
  redacted = redacted.replace(bearerRegex, 'Bearer [REDACTED: TOKEN]');

  return redacted.replace(/\b(?:sk-|ghp_|github_pat_|AIza)[\w-]{10,}/g,'[REDACTED]');
}


module.exports={redactText,isSensitiveFile}
