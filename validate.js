function isNonEmptyString(v, maxLen) {
  return typeof v === 'string' && v.trim().length > 0 && (!maxLen || v.length <= maxLen);
}

function isEmail(v) {
  return typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function isOneOf(v, options) {
  return options.indexOf(v) !== -1;
}

// Validates a request body against a simple rule map and returns
// an array of error strings (empty array = valid).
function validateBody(body, rules) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    errors.push('Request body must be a JSON object.');
    return errors;
  }
  for (const field of Object.keys(rules)) {
    const rule = rules[field];
    const value = body[field];
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push(field + ' is required.');
      continue;
    }
    if (value === undefined || value === null) continue;
    if (rule.type === 'string' && !isNonEmptyString(value, rule.maxLen)) {
      errors.push(field + ' must be a non-empty string' + (rule.maxLen ? (' under ' + rule.maxLen + ' characters') : '') + '.');
    }
    if (rule.type === 'email' && !isEmail(value)) {
      errors.push(field + ' must be a valid email address.');
    }
    if (rule.type === 'enum' && !isOneOf(value, rule.options)) {
      errors.push(field + ' must be one of: ' + rule.options.join(', ') + '.');
    }
    if (rule.type === 'boolean' && typeof value !== 'boolean') {
      errors.push(field + ' must be true or false.');
    }
    if (rule.type === 'number' && typeof value !== 'number') {
      errors.push(field + ' must be a number.');
    }
  }
  return errors;
}

module.exports = { validateBody, isNonEmptyString, isEmail, isOneOf };
