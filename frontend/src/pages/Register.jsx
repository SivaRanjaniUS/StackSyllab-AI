
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import AuthLayout from '../components/common/AuthLayout';
import GoogleAuth from '../components/common/GoogleAuth';

import Input from '../components/ui/Input';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';


function Register() {

  const { register } = useAuth();
  const { showToast } = useToast();

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);


  function updateField(field, value) {

    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: '',
    }));
  }


  async function handleSubmit(event) {

    event.preventDefault();

    if (submitting || googleBusy) return;

    const validationErrors = {};

    if (form.name.trim().length < 2) {

      validationErrors.name =
        'Please enter at least two characters.';
    }

    if (form.password.length < 8) {

      validationErrors.password =
        'Password must contain at least eight characters.';
    }

    if (form.password !== form.confirmPassword) {

      validationErrors.confirmPassword =
        'Passwords do not match.';
    }

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {

      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      showToast(
        'Account created successfully!',
        'success'
      );

      navigate('/check-email', {
        replace: true,
        state: {
          email: result.email,
          emailSent: result.verification_email_sent,
        },
      });

    } catch (error) {

      showToast(
        error.message || 'Registration failed',
        'error'
      );

    } finally {

      setSubmitting(false);
    }
  }


  return (

    <AuthLayout showGuestLink={!googleBusy}>

      <h1>Start your journey</h1>

      <p className="auth-description">
        Create your personalized learning space.
      </p>

      {!googleBusy && (

        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >

          <Input
            label="Full name"
            placeholder="Enter your name"
            autoComplete="name"
            value={form.name}
            error={errors.name}
            onChange={event =>
              updateField('name', event.target.value)
            }
            maxLength={100}
            required
          />

          <Input
            label="Email address"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            value={form.email}
            onChange={event =>
              updateField('email', event.target.value)
            }
            required
          />

          <PasswordInput
            label="Password"
            placeholder="Create a password"
            autoComplete="new-password"
            helperText="Use at least eight characters."
            value={form.password}
            error={errors.password}
            maxLength={128}
            onChange={event =>
              updateField('password', event.target.value)
            }
            required
          />

          <PasswordInput
            label="Confirm password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={form.confirmPassword}
            error={errors.confirmPassword}
            maxLength={128}
            onChange={event =>
              updateField(
                'confirmPassword',
                event.target.value
              )
            }
            required
          />

          <Button
            type="submit"
            className="auth-submit"
            loading={submitting}
          >
            Create account
          </Button>

        </form>

      )}

      <GoogleAuth
        disabled={submitting}
        onBusyChange={setGoogleBusy}
      />

      {!googleBusy && (

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </p>

      )}

    </AuthLayout>
  );
}

export default Register;
