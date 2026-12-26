import { Link } from 'react-router-dom';
import Alert from '../components/Alert.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ email, password }) {
  const problems = {};
  if (!email.trim()) problems.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(email.trim())) problems.email = 'Enter a valid email address.';
  if (!password) problems.password = 'Enter your password.';
  return problems;
}

export default function LoginPage() {
  usePageTitle('Log in');
  const { login, sessionExpired } = useAuth();
  const { values, errors, formError, submitting, handleChange, handleSubmit } = useAuthForm({
    initialValues: { email: '', password: '' },
    validate,
    submit: ({ email, password }) => login(email.trim(), password),
  });

  return (
    <AuthLayout
      title="Log in"
      subtitle="Welcome back. Pick up where you left off."
      footer={
        <>
          New to HireLane?{' '}
          <Link to="/register" className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-900">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {sessionExpired && !formError && (
          <Alert kind="info">Your session expired, so you were logged out. Please log in again to continue.</Alert>
        )}
        {formError && <Alert>{formError}</Alert>}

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
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
