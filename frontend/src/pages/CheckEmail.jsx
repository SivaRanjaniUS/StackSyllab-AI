
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';

import AuthLayout from '../components/common/AuthLayout';
import Button from '../components/ui/Button';

import './EmailVerification.css';


function CheckEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || '';
  const emailSent = location.state?.emailSent;

  return (
    <AuthLayout>

      <div className="verification-icon">
        <Mail size={32} aria-hidden="true" />
      </div>

      <h1 className="verification-heading">
        {emailSent === false
          ? 'One more step'
          : 'Check your inbox'}
      </h1>

      <p className="auth-description verification-description">
        {emailSent === false
          ? 'Your account is ready, but we could not send your verification email.'
          : 'Verify your email address to unlock your personalized learning workspace.'}
      </p>

      {email && (
        <div className="verification-email">
          {email}
        </div>
      )}

      <div
        className={`verification-notice ${
          emailSent === false
            ? 'verification-notice--warning'
            : ''
        }`}
      >
        {emailSent === false
          ? 'Please wait at least one minute before requesting another verification email.'
          : 'Open your verification email and follow the instructions. Remember to check your spam folder if you cannot find it.'}
      </div>

      <div className="verification-actions">

        <Button
          className="auth-submit"
          onClick={() =>
            navigate('/resend-verification', {
              state: { email },
            })
          }
        >
          Request verification email
        </Button>

        <Link
          to="/login"
          state={{ email }}
          className="verification-text-link"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sign in
        </Link>

      </div>

      <div className="verification-footer">
        <p>
          Verification links are valid for 30 minutes.
        </p>
      </div>

    </AuthLayout>
  );
}

export default CheckEmail;
