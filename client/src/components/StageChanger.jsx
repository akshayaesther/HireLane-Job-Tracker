import { useRef, useState } from 'react';
import { changeStage } from '../api/applications.js';
import { describeError } from '../api/client.js';
import { STAGES } from '../constants/stages.js';
import { todayKey } from '../utils/dates.js';
import Alert from './Alert.jsx';
import Button from './Button.jsx';
import FormField from './FormField.jsx';

/**
 * Moves an application to another stage, optionally on a past date.
 * This calls the stage endpoint (never the edit endpoint), so the history gets its new entry.
 */
export default function StageChanger({ application, onChanged }) {
  const [stage, setStage] = useState(application.stage);
  const [date, setDate] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const today = todayKey();

  const unchanged = stage === application.stage;

  async function handleSubmit(event) {
    event.preventDefault();
    if (inFlight.current || unchanged) return;
    if (date && date > today) {
      setErrors({ changedAt: "Stage date can't be in the future." });
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setErrors({});
    setFormError('');
    try {
      const { data } = await changeStage(application.id, stage, date || undefined);
      setDate('');
      onChanged(data.application, application.stage);
    } catch (error) {
      const { message, fieldErrors } = describeError(error);
      if (fieldErrors.changedAt) setErrors({ changedAt: fieldErrors.changedAt });
      else setFormError(message);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert>{formError}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="move-stage" label="Move to stage" as="select" value={stage} onChange={(event) => setStage(event.target.value)}>
          {STAGES.map((name) => (
            <option key={name} value={name}>
              {name === application.stage ? `${name} (current)` : name}
            </option>
          ))}
        </FormField>
        <FormField
          id="changedAt"
          label="Date (optional)"
          type="date"
          max={today}
          hint="Leave empty for today, or pick an earlier date."
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            setErrors({});
          }}
          error={errors.changedAt}
        />
      </div>
      <Button type="submit" loading={submitting} disabled={unchanged}>
        {submitting ? 'Moving…' : 'Move'}
      </Button>
    </form>
  );
}
