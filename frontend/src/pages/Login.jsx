
import { useState } from 'react';

import {
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import AuthLayout from '../components/common/AuthLayout';
import GoogleAuth from '../components/common/GoogleAuth';

import Input from '../components/ui/Input';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import './EmailVerification.css';


function Login() {

  const { login } = useAuth();
  const { showToast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.email || ''
  );

  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const [
    verificationRequired,
    setVerificationRequired
  ] = useState(false);


  async function handleSubmit(event) {

    event.preventDefault();

    if (submitting || googleBusy) return;

    setSubmitting(true);
    setVerificationRequired(false);

    try {

      await login({
        email: email.trim(),
        password,
      });

      showToast(
        'Welcome back!',
        'success'
      );

      navigate('/dashboard', {
        replace: true,
      });

    } catch (error) {

      if (
        error.status === 403 &&
        error.message ===
          'Please verify your email before signing in.'
      ) {

        setVerificationRequired(true);
        setPassword('');
      }

      showToast(
        error.message || 'Sign-in failed.',
        'error'
      );

    } finally {

      setSubmitting(false);
    }
  }


  return (

    <AuthLayout showGuestLink={!googleBusy}>

      <h1>Welcome back</h1>

      <p className="auth-description">
        Continue your personalized learning journey.
      </p>

      {!googleBusy && (

        <>

          {verificationRequired && (

            <div
              className="verification-notice verification-notice--warning"
              role="alert"
            >

              <p>
                Please verify your email address
                before signing in.
              </p>

              <Button
                variant="secondary"
                onClick={() =>
                  navigate('/resend-verification', {
                    state: {
                      email: email.trim(),
                    },
                  })
                }
              >
                Request verification email
              </Button>

            </div>

          )}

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
              onChange={event => {
                setEmail(event.target.value);
                setVerificationRequired(false);
              }}
              required
            />

            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              maxLength={128}
              onChange={event =>
                setPassword(event.target.value)
              }
              required
            />

            <div className="forgot-password-link">

              <Link
                to="/forgot-password"
                state={{
                  email: email.trim(),
                }}
              >
                Forgot password?
              </Link>

            </div>

            <Button
              type="submit"
              className="auth-submit"
              loading={submitting}
            >
              Sign in
            </Button>

          </form>

        </>

      )}

      <GoogleAuth
        disabled={submitting}
        onBusyChange={setGoogleBusy}
      />

      {!googleBusy && (

        <p className="auth-switch">
          New here?{' '}
          <Link to="/register">Create account</Link>
        </p>

      )}

    </AuthLayout>
  );
}

export default Login;
