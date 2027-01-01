
import { useState } from 'react';
import {
  Link,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import {
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';

import AuthLayout from '../components/common/AuthLayout';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';

import { verifyEmail } from '../services/authService';
import { useToast } from '../context/useToast';

import './EmailVerification.css';


function VerifyEmail() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [searchParams] = useSearchParams();

  const token = searchParams.get('token') || '';

  const invalidLink = !token || token.length > 256;

  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || invalidLink || verified) {
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await verifyEmail({
        token,
        password,
      });

      setVerified(true);
      setPassword('');

      showToast(
        'Email verified successfully!',
        'success'
      );

    } catch (requestError) {
      setError(
        requestError.message ||
        'Unable to verify your email. Please try again.'
      );

      setPassword('');

    } finally {
      setSubmitting(false);
    }
  }

  if (verified) {
    return (
      <AuthLayout>

        <div className="verification-icon verification-icon--success">
          <CheckCircle size={34} aria-hidden="true" />
        </div>

        <h1 className="verification-heading">
          Email verified!
        </h1>

        <p className="auth-description verification-description">
          Your email has been verified successfully.
          Your personalized learning journey awaits.
        </p>

        <div className="verification-actions">
          <Button
            className="auth-submit"
            onClick={() =>
              navigate('/login', { replace: true })
            }
          >
            Continue to sign in
          </Button>
        </div>

      </AuthLayout>
    );
  }

  if (invalidLink) {
    return (
      <AuthLayout>

        <div className="verification-icon verification-icon--error">
          <AlertCircle size={34} aria-hidden="true" />
        </div>

        <h1 className="verification-heading">
          Invalid verification link
        </h1>

        <p className="auth-description verification-description">
          This verification link is incomplete or invalid.
          Request a new link to continue.
        </p>

        <div className="verification-actions">

          <Button
            className="auth-submit"
            onClick={() =>
              navigate('/resend-verification', {
                replace: true,
              })
            }
          >
            Request a new link
          </Button>

          <Link
            to="/login"
            className="verification-text-link"
          >
            Back to sign in
          </Link>

        </div>

      </AuthLayout>
    );
  }

  return (
    <AuthLayout>

      <div className="verification-icon">
        <ShieldCheck size={34} aria-hidden="true" />
      </div>

      <h1 className="verification-heading">
        You're almost there!
      </h1>

      <p className="auth-description verification-description">
        Confirm your account password to verify your
        email address and activate your learning workspace.
      </p>

      {error && (
        <div
          className="verification-notice verification-notice--error"
          role="alert"
        >
          {error}
        </div>
      )}

      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >

        <PasswordInput
          label="Confirm your password"
          placeholder="Enter your account password"
          autoComplete="current-password"
          value={password}
          maxLength={128}
          onChange={event => {
            setPassword(event.target.value);
            setError('');
          }}
          required
          disabled={submitting}
        />

        <Button
          type="submit"
          className="auth-submit"
          loading={submitting}
        >
          Verify my email
        </Button>

      </form>

      <div className="verification-footer">

        <p>
          Having trouble with your verification link?
        </p>

        <Link to="/resend-verification">
          Request a new verification email
        </Link>

      </div>

      <div className="verification-actions">
        <Link
          to="/login"
          className="verification-text-link"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

    </AuthLayout>
  );
}

export default VerifyEmail;
