
import { useState, useEffect } from 'react';

import {
  Link,
  useLocation,
} from 'react-router-dom';

import {
  KeyRound,
  MailCheck,
  ArrowLeft,
} from 'lucide-react';

import AuthLayout from '../components/common/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

import { forgotPassword } from '../services/authService';
import { useToast } from '../context/useToast';

import './EmailVerification.css';


function ForgotPassword() {

  const location = useLocation();
  const { showToast } = useToast();

  const [email, setEmail] = useState(
    location.state?.email || ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [requested, setRequested] = useState(false);
  const [message, setMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);


  useEffect(() => {

    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown(previous => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);

  }, [cooldown]);


  async function handleSubmit(event) {

    event.preventDefault();

    if (submitting || cooldown > 0) return;

    setSubmitting(true);

    try {

      const response = await forgotPassword({
        email: email.trim(),
      });

      setMessage(response.message);
      setRequested(true);
      setCooldown(60);

      showToast(
        'Password reset request received.',
        'success'
      );

    } catch (error) {

      showToast(
        error.message ||
          'Unable to process your request. Please try again.',
        'error'
      );

    } finally {

      setSubmitting(false);

    }
  }


  return (

    <AuthLayout>

      <div className="verification-icon">

        {requested ? (
          <MailCheck size={32} />
        ) : (
          <KeyRound size={32} />
        )}

      </div>


      <h1 className="verification-heading">

        {requested
          ? 'Check your email'
          : 'Forgot password?'}

      </h1>


      <p className="verification-description">

        {requested
          ? message
          : "It happens. Enter your registered email address and we'll help you get back to your learning."}

      </p>


      {requested && (

        <div className="verification-notice">

          Any password reset link sent to your
          email expires in 15 minutes.

          A newly issued link replaces any
          previous unused reset link.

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
            setRequested(false);
            setMessage('');

          }}
          disabled={submitting || cooldown > 0}
          required
        />


        <Button
          type="submit"
          className="auth-submit"
          loading={submitting}
          disabled={cooldown > 0}
        >

          {cooldown > 0
            ? `Request again in ${cooldown}s`
            : requested
              ? 'Send another reset link'
              : 'Send reset link'}

        </Button>

      </form>


      <div className="verification-footer">

        <Link
          className="verification-text-link"
          to="/login"
          state={{ email: email.trim() }}
        >

          <ArrowLeft size={16} />

          Back to sign in

        </Link>

      </div>

    </AuthLayout>

  );

}


export default ForgotPassword;
