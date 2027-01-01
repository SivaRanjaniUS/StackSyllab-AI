
import { useState } from 'react';

import {
  Link,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import {
  LockKeyhole,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';

import AuthLayout from '../components/common/AuthLayout';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';

import { resetPassword } from '../services/authService';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import './EmailVerification.css';


function ResetPassword() {

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const { logout } = useAuth();
  const { showToast } = useToast();

  const token = searchParams.get('token') || '';

  const invalidToken =
    !token || token.length > 256;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');


  async function handleSubmit(event) {

    event.preventDefault();

    if (submitting || invalidToken || success) return;

    setErrorMessage('');


    if (password.length < 8 || password.length > 128) {

      setErrorMessage(
        'Password must contain 8 to 128 characters.'
      );

      return;

    }


    if (password !== confirmPassword) {

      setErrorMessage(
        'Passwords do not match.'
      );

      return;

    }


    setSubmitting(true);


    try {

      await resetPassword({
        token,
        new_password: password,
      });

      setPassword('');
      setConfirmPassword('');

      setSuccess(true);

      logout();

      showToast(
        'Password reset successfully!',
        'success'
      );

      // Remove the consumed token from the current URL.
      navigate('/reset-password', {
        replace: true,
      });

    } catch (error) {

      setErrorMessage(
        error.message ||
          'Unable to reset your password. Please try again.'
      );

    } finally {

      setSubmitting(false);

    }

  }


  // Successful password reset
  if (success) {

    return (

      <AuthLayout>

        <div className="verification-icon">

          <CheckCircle
            size={32}
            color="var(--color-success)"
          />

        </div>


        <h1 className="verification-heading">

          Password reset successful!

        </h1>


        <p className="verification-description">

          Your password has been updated securely.
          Please sign in with your new password
          to continue learning.

        </p>


        <div className="verification-notice">

          Previous login sessions have been
          invalidated for your account.

        </div>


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


  // Missing or malformed reset token
  if (invalidToken) {

    return (

      <AuthLayout>

        <div className="verification-icon">

          <AlertCircle
            size={32}
            color="var(--color-error)"
          />

        </div>


        <h1 className="verification-heading">

          Invalid reset link

        </h1>


        <p className="verification-description">

          This password reset link is incomplete
          or invalid. Please request a new link
          to reset your password.

        </p>


        <div className="verification-actions">

          <Button
            className="auth-submit"
            onClick={() =>
              navigate('/forgot-password', {
                replace: true,
              })
            }
          >

            Request a new reset link

          </Button>

          <Link
            className="verification-text-link"
            to="/login"
          >

            <ArrowLeft size={16} />

            Back to sign in

          </Link>

        </div>

      </AuthLayout>

    );

  }


  // Password reset form
  return (

    <AuthLayout>

      <div className="verification-icon">

        <LockKeyhole size={32} />

      </div>


      <h1 className="verification-heading">

        Reset your password

      </h1>


      <p className="verification-description">

        Create a new password to securely
        access your learning workspace.

      </p>


      {errorMessage && (

        <div
          className="verification-notice verification-notice--error"
          role="alert"
        >

          {errorMessage}

        </div>

      )}


      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >

        <PasswordInput
          label="New password"
          placeholder="Enter your new password"
          autoComplete="new-password"
          value={password}
          onChange={event => {

            setPassword(event.target.value);
            setErrorMessage('');

          }}
          minLength={8}
          maxLength={128}
          disabled={submitting}
          required
        />


        <PasswordInput
          label="Confirm new password"
          placeholder="Confirm your new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={event => {

            setConfirmPassword(event.target.value);
            setErrorMessage('');

          }}
          minLength={8}
          maxLength={128}
          disabled={submitting}
          required
        />


        <Button
          type="submit"
          className="auth-submit"
          loading={submitting}
        >

          Reset password

        </Button>

      </form>


      <div className="verification-footer">

        <Link
          className="verification-text-link"
          to="/forgot-password"
        >

          Need a new reset link?

        </Link>

        <Link
          className="verification-text-link"
          to="/login"
        >

          <ArrowLeft size={16} />

          Back to sign in

        </Link>

      </div>

    </AuthLayout>

  );

}


export default ResetPassword;
