
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';

import AuthLayout from '../components/common/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

import { resendVerification } from '../services/authService';
import { useToast } from '../context/useToast';

import './EmailVerification.css';


function ResendVerification() {
  const location = useLocation();
  const { showToast } = useToast();

  const [email, setEmail] = useState(
    location.state?.email || ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown(previous => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);

  }, [cooldown]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || cooldown > 0) {
      return;
    }

    setSubmitting(true);
    setMessage('');

    try {
      const result = await resendVerification({
        email: email.trim(),
      });

      setMessage(result.message);
      setCooldown(60);

      showToast(
        'Verification request received.',
        'success'
      );

    } catch (error) {
      showToast(
        error.message ||
        'Unable to process your request.',
        'error'
      );

    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>

      <div className="verification-icon">
        <Mail size={32} aria-hidden="true" />
      </div>

      <h1 className="verification-heading">
        Need a new link?
      </h1>

      <p className="auth-description verification-description">
        Enter your registered email address to request
        another verification email.
      </p>

      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >

        <Input
          label="Email address"
          type="email"
          placeholder="Enter your registered email"
          autoComplete="email"
          value={email}
          onChange={event => {
            setEmail(event.target.value);
            setMessage('');
          }}
          required
          disabled={submitting || cooldown > 0}
        />

        <Button
          type="submit"
          className="auth-submit"
          loading={submitting}
          disabled={cooldown > 0}
        >
          {cooldown > 0
            ? `Request again in ${cooldown}s`
            : 'Send verification email'}
        </Button>

      </form>

      {message && (
        <div
          className="verification-notice"
          role="status"
        >
          {message}
        </div>
      )}

      <div className="verification-footer">
        <p>
          If a new link is issued, your previous
          verification link will no longer work.
        </p>
      </div>

      <div className="verification-actions">
        <Link
          to="/login"
          state={{ email: email.trim() }}
          className="verification-text-link"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

    </AuthLayout>
  );
}

export default ResendVerification;
