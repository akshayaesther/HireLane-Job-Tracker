import { Link } from 'react-router-dom';
import Alert from '../components/Alert.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// These checks only save a round trip. The server checks everything again, and its messages win.
function validate({ name, email, password }) {
  const problems = {};
  if (!name.trim()) problems.name = 'Enter your name.';
  else if (name.trim().length > 80) problems.name = 'Name must be at most 80 characters.';
  if (!email.trim()) problems.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(email.trim())) problems.email = 'Enter a valid email address.';
  if (!password) problems.password = 'Choose a password.';
  else if (password.length < 8) problems.password = 'Password must be at least 8 characters.';
  return problems;
}

export default function RegisterPage() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const { values, errors, formError, submitting, handleChange, handleSubmit } = useAuthForm({
    initialValues: { name: '', email: '', password: '' },
    validate,
    submit: ({ name, email, password }) => register(name.trim(), email.trim(), password),
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes a minute. Your applications stay private to you."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-900">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && <Alert>{formError}</Alert>}

        <FormField
          id="name"
          label="Name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
        <FormField
          id="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          revealable
          autoComplete="new-password"
          hint="At least 8 characters."
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
