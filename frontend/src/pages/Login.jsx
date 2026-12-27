import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import AuthLayout from '../components/common/AuthLayout';
import Input from '../components/ui/Input';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();

  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);

    try {
      await login({
        email: email.trim(),
        password,
      });

      showToast('Welcome back!', 'success');

      navigate('/dashboard', { replace: true });

    } catch (error) {
      showToast(
        error.message || 'Unable to sign in',
        'error'
      );

    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>

      <h1>Welcome back</h1>

      <p className="auth-description">
        Continue your learning journey.
      </p>

      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >

        <Input
          label="Email address"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          value={email}
          onChange={event => setEmail(event.target.value)}
          required
        />

        <PasswordInput
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
        />

        <Button
          type="submit"
          className="auth-submit"
          loading={submitting}
        >
          Sign in
        </Button>

      </form>

      <p className="auth-switch">
        New here?{' '}
        <Link to="/register">Create account</Link>
      </p>

    </AuthLayout>
  );
}

export default Login;