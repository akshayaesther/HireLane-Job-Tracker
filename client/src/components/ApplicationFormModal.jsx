import { useRef, useState } from 'react';
import { createApplication, updateApplication } from '../api/applications.js';
import { describeError } from '../api/client.js';
import { POST_APPLIED_STAGES, SOURCES, STAGES } from '../constants/stages.js';
import { toDayKey, todayKey } from '../utils/dates.js';
import Alert from './Alert.jsx';
import Button from './Button.jsx';
import FormField from './FormField.jsx';
import Modal from './Modal.jsx';
import StageBadge from './StageBadge.jsx';

const FIELD_ORDER = ['company', 'role', 'jobLink', 'location', 'source', 'stage', 'appliedDate', 'stageDate', 'nextFollowUpDate', 'notes'];

function initialValues(application) {
  return {
    company: application?.company ?? '',
    role: application?.role ?? '',
    jobLink: application?.jobLink ?? '',
    location: application?.location ?? '',
    source: application?.source ?? 'Other',
    stage: application?.stage ?? 'Wishlist',
    appliedDate: application?.appliedDate ? toDayKey(application.appliedDate) : '',
    stageDate: '',
    nextFollowUpDate: application?.nextFollowUpDate ? toDayKey(application.nextFollowUpDate) : '',
    notes: application?.notes ?? '',
  };
}

function isWebAddress(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * One form for both adding and editing.
 *  - Adding: you can also pick the stage and past dates, to record an older application correctly.
 *  - Editing: the stage is shown but not editable here (stage changes are recorded separately,
 *    so the history stays accurate). Editing the applied date also moves the Applied history entry.
 */
export default function ApplicationFormModal({ application, onClose, onSaved }) {
  const isEdit = Boolean(application);
  const [values, setValues] = useState(() => initialValues(application));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  const today = todayKey();
  const stage = isEdit ? application.stage : values.stage;
  const hasAppliedEntry = Boolean(application?.stageHistory?.some((entry) => entry.stage === 'Applied'));
  const showAppliedDate = isEdit ? stage !== 'Wishlist' || hasAppliedEntry : stage !== 'Wishlist';
  const showStageDate = !isEdit && stage !== 'Applied';

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => {
      const next = { ...current, [name]: value };
      if (name === 'stage' && value === 'Wishlist') next.appliedDate = ''; // a wishlist item has no applied date
      return next;
    });
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    setFormError('');
  }

  function validate() {
    const problems = {};
    const { company, role, jobLink, appliedDate, stageDate, notes } = values;

    if (!company.trim()) problems.company = 'Company is required.';
    else if (company.trim().length > 120) problems.company = 'Company must be at most 120 characters.';
    if (!role.trim()) problems.role = 'Role is required.';
    else if (role.trim().length > 120) problems.role = 'Role must be at most 120 characters.';
    if (jobLink.trim() && !isWebAddress(jobLink.trim())) {
      problems.jobLink = 'Job link must be a web address starting with http:// or https://.';
    }
    if (notes.length > 5000) problems.notes = 'Notes must be at most 5000 characters.';

    if (showAppliedDate && appliedDate && appliedDate > today) problems.appliedDate = "Applied date can't be in the future.";
    if (showStageDate && stageDate && stageDate > today) problems.stageDate = "Stage date can't be in the future.";
    if (!isEdit && POST_APPLIED_STAGES.includes(stage) && appliedDate && appliedDate > (stageDate || today)) {
      problems.appliedDate = "Applied date can't be later than the stage date.";
    }
    return problems;
  }

  function buildPayload() {
    const payload = {
      company: values.company.trim(),
      role: values.role.trim(),
      jobLink: values.jobLink.trim(),
      location: values.location.trim(),
      source: values.source,
      notes: values.notes.trim(),
      nextFollowUpDate: values.nextFollowUpDate, // '' means "none" (and clears it when editing)
    };
    if (isEdit) {
      if (showAppliedDate) payload.appliedDate = values.appliedDate;
      return payload;
    }
    payload.stage = values.stage;
    if (showAppliedDate && values.appliedDate) payload.appliedDate = values.appliedDate;
    if (showStageDate && values.stageDate) payload.stageDate = values.stageDate;
    return payload;
  }

  function focusFirstError(fieldErrors) {
    const first = FIELD_ORDER.find((name) => fieldErrors[name]);
    if (first) document.getElementById(first)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (inFlight.current) return;

    const problems = validate();
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      setFormError('');
      focusFirstError(problems);
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setErrors({});
    setFormError('');
    try {
      const payload = buildPayload();
      const { data } = isEdit
        ? await updateApplication(application.id, payload)
        : await createApplication(payload);
      onSaved(data.application);
    } catch (error) {
      const { message, fieldErrors } = describeError(error);
      const shown = {};
      for (const name of FIELD_ORDER) if (fieldErrors[name]) shown[name] = fieldErrors[name];
      setErrors(shown);
      if (Object.keys(shown).length > 0) focusFirstError(shown);
      else setFormError(message);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  const appliedLabel = isEdit ? 'Applied date' : stage === 'Applied' ? 'Applied date' : 'Applied date (optional)';
  const appliedHint = isEdit
    ? 'Changing this also moves the Applied entry in the stage history.'
    : stage === 'Applied'
      ? 'Leave empty for today. Pick an earlier date if you applied in the past.'
      : 'If you already applied, add the date so the history starts with Applied.';
  const stageDateLabel = stage === 'Wishlist' ? 'Date added (optional)' : `Date it moved to ${stage} (optional)`;

  return (
    <Modal title={isEdit ? 'Edit application' : 'Add application'} onClose={onClose} busy={submitting}>
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {formError && <Alert>{formError}</Alert>}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="company" label="Company" required maxLength={120} autoComplete="off" value={values.company} onChange={handleChange} error={errors.company} />
            <FormField id="role" label="Role" required maxLength={120} autoComplete="off" value={values.role} onChange={handleChange} error={errors.role} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="source" label="Source" as="select" value={values.source} onChange={handleChange} error={errors.source}>
              {SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </FormField>
            <FormField id="location" label="Location" maxLength={120} autoComplete="off" value={values.location} onChange={handleChange} error={errors.location} />
          </div>

          <FormField
            id="jobLink"
            label="Job link"
            type="url"
            inputMode="url"
            placeholder="https://"
            autoComplete="off"
            value={values.jobLink}
            onChange={handleChange}
            error={errors.jobLink}
          />

          {isEdit ? (
            <div>
              <span className="mb-1.5 block text-sm font-medium text-stone-800">Stage</span>
              <div className="flex flex-wrap items-center gap-2">
                <StageBadge stage={application.stage} />
                <span className="text-sm text-stone-500">Change the stage from the board or the details page, so the history stays accurate.</span>
              </div>
            </div>
          ) : (
            <FormField id="stage" label="Stage" as="select" value={values.stage} onChange={handleChange} error={errors.stage}>
              {STAGES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </FormField>
          )}

          {(showAppliedDate || showStageDate) && (
            <div className="grid gap-5 sm:grid-cols-2">
              {showAppliedDate && (
                <FormField
                  id="appliedDate"
                  label={appliedLabel}
                  type="date"
                  max={today}
                  hint={appliedHint}
                  value={values.appliedDate}
                  onChange={handleChange}
                  error={errors.appliedDate}
                />
              )}
              {showStageDate && (
                <FormField
                  id="stageDate"
                  label={stageDateLabel}
                  type="date"
                  max={today}
                  hint="Leave empty for today."
                  value={values.stageDate}
                  onChange={handleChange}
                  error={errors.stageDate}
                />
              )}
            </div>
          )}

          <FormField
            id="nextFollowUpDate"
            label="Next follow-up (optional)"
            type="date"
            value={values.nextFollowUpDate}
            onChange={handleChange}
            error={errors.nextFollowUpDate}
          />

          <FormField id="notes" label="Notes" as="textarea" rows={4} maxLength={5000} value={values.notes} onChange={handleChange} error={errors.notes} />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-stone-200 px-5 py-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
