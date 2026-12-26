import { z } from 'zod';
import { STAGES, SOURCES } from '../models/constants.js';
import { parseDayInput } from '../utils/dates.js';

// ---------- small building blocks ----------

/** A trimmed text field. Missing/wrong-type values get a clear message with the field's label. */
function text(label, max, { required = false } = {}) {
  let schema = z
    .string({
      error: (issue) =>
        issue.input === undefined ? `${label} is required.` : `${label} must be text.`,
    })
    .trim()
    .max(max, `${label} must be at most ${max} characters.`);
  if (required) schema = schema.min(1, `${label} is required.`);
  return schema;
}

/** A date sent as "YYYY-MM-DD" (or a full ISO date-time). Becomes a day key like "2026-12-26". */
function day(label) {
  return z
    .string({ error: `${label} must be a date like 2026-12-26.` })
    .refine((value) => parseDayInput(value) !== null, `${label} must be a real date like 2026-12-26.`)
    .transform((value) => parseDayInput(value));
}

const jobLink = text('Job link', 2048).refine((value) => {
  if (value === '') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}, 'Job link must be a web address starting with http:// or https://.');

const source = z.enum(SOURCES, { error: `Source must be one of: ${SOURCES.join(', ')}.` });
const stage = z.enum(STAGES, { error: `Stage must be one of: ${STAGES.join(', ')}.` });

// ---------- auth ----------

const email = z
  .string({
    error: (issue) => (issue.input === undefined ? 'Email is required.' : 'Email must be text.'),
  })
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long.')
  .pipe(z.email({ error: 'Enter a valid email address.' }));

export const registerSchema = z.object({
  name: text('Name', 80, { required: true }),
  email,
  password: z
    .string({
      error: (issue) =>
        issue.input === undefined ? 'Password is required.' : 'Password must be text.',
    })
    .min(8, 'Password must be at least 8 characters.')
    // bcrypt only uses the first 72 bytes, so longer passwords would be silently cut. Refuse instead.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password must be at most 72 characters.'),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.'),
});

// ---------- applications ----------

export const createApplicationSchema = z.object({
  company: text('Company', 120, { required: true }),
  role: text('Role', 120, { required: true }),
  jobLink: jobLink.optional(),
  location: text('Location', 120).optional(),
  notes: text('Notes', 5000).optional(),
  source: source.optional(),
  stage: stage.optional(),
  appliedDate: day('Applied date').optional(),
  nextFollowUpDate: day('Follow-up date').optional(),
  stageDate: day('Stage date').optional(),
});

// Used by PUT. Unknown keys, including `stage`, `stageHistory` and `user`, are dropped by zod
// (it strips keys that are not listed here), so this route can never change them.
// A date set to null clears it.
export const editApplicationSchema = z.object({
  company: text('Company', 120, { required: true }).optional(),
  role: text('Role', 120, { required: true }).optional(),
  jobLink: jobLink.optional(),
  location: text('Location', 120).optional(),
  notes: text('Notes', 5000).optional(),
  source: source.optional(),
  appliedDate: day('Applied date').nullable().optional(),
  nextFollowUpDate: day('Follow-up date').nullable().optional(),
});

export const changeStageSchema = z.object({
  stage, // required: no .optional()
  changedAt: day('Stage date').optional(),
});

export const undoSchema = z.object({
  expectedStage: stage.optional(),
});

/** HTML forms send "" for an empty field. Treat "" and null as "not provided" before validating. */
export function dropEmpty(body, keys) {
  const copy = { ...(body ?? {}) };
  for (const key of keys) {
    if (copy[key] === '' || copy[key] === null) delete copy[key];
  }
  return copy;
}
