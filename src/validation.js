/**
 * Validation engine for Menora Proto.
 * Validates field values based on the validation rules from the schema.
 */

const DEFAULT_MESSAGES = {
  required: (fieldName) => `יש להזין ${fieldName || 'שדה זה'}`,
  numeric: 'יש להזין מספרים בלבד',
  alpha: 'יש להזין אותיות בלבד',
  email: 'כתובת דוא"ל אינה תקינה',
  israeliId: 'תעודת זהות אינה תקינה',
  israeliIdLength: 'תעודת זהות חייבת להכיל 9 ספרות',
  phone: 'מספר טלפון נייד אינו תקין',
  date: 'פורמט שגוי — DD.MM.YYYY',
  dateFuture: 'תאריך לידה לא יכול להיות עתידי',
  minAge: (n) => `גיל מינימלי ${n}`,
  maxAge: (n) => `גיל מקסימלי ${n}`,
  min: (min) => `הערך המינימלי הוא ${min}`,
  max: (max) => `הערך המקסימלי הוא ${max}`,
  minLength: (min) => `יש להזין לפחות ${min} תווים`,
  maxLength: (max) => `ניתן להזין עד ${max} תווים`,
  pattern: 'הערך שהוזן אינו תקין',
  values: (vals) => `הערכים המותרים: ${vals.join(', ')}`,
};

function validateIsraeliId(id) {
  if (!id || id.length > 9) return false;
  const padded = id.padStart(9, '0');
  if (!/^\d{9}$/.test(padded)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let digit = parseInt(padded[i]) * ((i % 2) + 1);
    if (digit > 9) digit -= 9;
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * Validate a single field value against its validation rules.
 * @param {*} value - The field value
 * @param {object} validation - The validation rules object
 * @param {string} fieldType - The component type (input, select, checkbox, etc.)
 * @returns {string|null} Error message or null if valid
 */
export function validateField(value, validation, fieldType, fieldName) {
  if (!validation) return null;

  const {
    required,
    type,
    min,
    max,
    minLength,
    maxLength,
    pattern,
    values,
    message,
  } = validation;

  // Required check — constraint-specific: "יש להזין {fieldName}" (DESIGN.md)
  if (required) {
    if (fieldType === 'checkbox') {
      if (!value) return message || DEFAULT_MESSAGES.required(fieldName);
    } else if (value === undefined || value === null || value === '') {
      return message || DEFAULT_MESSAGES.required(fieldName);
    }
  }

  // Skip further validation if empty and not required
  if (value === undefined || value === null || value === '') return null;

  const strValue = String(value);

  // Type-based validation
  if (type === 'numeric') {
    if (!/^\d+$/.test(strValue)) return message || DEFAULT_MESSAGES.numeric;
  }

  if (type === 'alpha') {
    if (!/^[\u0590-\u05FFa-zA-Z\s]+$/.test(strValue)) return message || DEFAULT_MESSAGES.alpha;
  }

  if (type === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strValue)) return message || DEFAULT_MESSAGES.email;
  }

  if (type === 'israeliId') {
    // Constraint-specific errors per DESIGN.md
    if (strValue.length !== 9 || !/^\d+$/.test(strValue)) {
      return message || DEFAULT_MESSAGES.israeliIdLength;
    }
    if (!validateIsraeliId(strValue)) {
      return message || DEFAULT_MESSAGES.israeliId;
    }
  }

  if (type === 'phone') {
    if (!/^05\d{8}$/.test(strValue)) return message || DEFAULT_MESSAGES.phone;
  }

  // Min/max numeric
  if (min !== undefined) {
    const num = parseFloat(strValue);
    if (isNaN(num) || num < min) return message || DEFAULT_MESSAGES.min(min);
  }

  if (max !== undefined) {
    const num = parseFloat(strValue);
    if (isNaN(num) || num > max) return message || DEFAULT_MESSAGES.max(max);
  }

  // Length
  if (minLength !== undefined && strValue.length < minLength) {
    return message || DEFAULT_MESSAGES.minLength(minLength);
  }

  if (maxLength !== undefined && strValue.length > maxLength) {
    return message || DEFAULT_MESSAGES.maxLength(maxLength);
  }

  // Pattern
  if (pattern) {
    try {
      const regex = new RegExp(pattern);
      if (!regex.test(strValue)) return message || DEFAULT_MESSAGES.pattern;
    } catch {
      // Invalid regex, skip
    }
  }

  // Allowed values
  if (values && values.length > 0) {
    if (!values.includes(strValue)) return message || DEFAULT_MESSAGES.values(values);
  }

  return null;
}

/**
 * Validate all fields in a page definition.
 * @param {object[]} components - The components array
 * @param {object} formValues - Current form values keyed by field id
 * @returns {object} Map of field id -> error message
 */
export function validateAll(components, formValues) {
  const errors = {};

  function walkComponents(comps) {
    for (const comp of comps) {
      if (comp.type === 'group' && comp.components) {
        walkComponents(comp.components);
        continue;
      }

      if (comp.id && comp.validation) {
        const value = formValues[comp.id];
        const error = validateField(value, comp.validation, comp.type, comp.label);
        if (error) errors[comp.id] = error;
      }
    }
  }

  walkComponents(components);
  return errors;
}

/**
 * Extract default form values from components.
 */
export function getDefaultValues(components) {
  const values = {};

  function walkComponents(comps) {
    for (const comp of comps) {
      if (comp.type === 'group' && comp.components) {
        walkComponents(comp.components);
        continue;
      }

      if (comp.id) {
        if (comp.type === 'checkbox') {
          values[comp.id] = comp.checked || false;
        } else if (comp.type === 'tabs') {
          values[comp.id] = comp.activeTab || 0;
        } else {
          values[comp.id] = comp.value || '';
        }
      }
    }
  }

  walkComponents(components);
  return values;
}
