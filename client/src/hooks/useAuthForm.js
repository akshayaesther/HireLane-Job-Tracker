import { useRef, useState } from 'react';
import { describeError } from '../api/client.js';

/**
 * Shared behaviour of the login and register forms:
 *  - keeps the field values and the error shown under each field
 *  - checks the fields in the browser first (`validate`), then sends them (`submit`)
 *  - puts server errors next to the right field, and anything else in a message above the form
 *  - blocks double submits while a request is running
 */
export function useAuthForm({ initialValues, validate, submit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // State updates land a moment after the click, so a ref is what really blocks a second submit.
  const inFlight = useRef(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    // Typing in a field clears that field's error, so stale messages do not linger.
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    setFormError('');
  }

  function focusFirstError(fieldErrors) {
    const first = Object.keys(initialValues).find((name) => fieldErrors[name]);
    if (first) document.getElementById(first)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (inFlight.current) return;

    const problems = validate(values);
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
      await submit(values);
      // On success the auth context flips to "authenticated" and the route guard moves us to /applications.
    } catch (error) {
      const { message, fieldErrors } = describeError(error);
      const shownNextToFields = {};
      for (const name of Object.keys(initialValues)) {
        if (fieldErrors[name]) shownNextToFields[name] = fieldErrors[name];
      }
      setErrors(shownNextToFields);
      if (Object.keys(shownNextToFields).length > 0) focusFirstError(shownNextToFields);
      else setFormError(message);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, handleChange, handleSubmit };
}
