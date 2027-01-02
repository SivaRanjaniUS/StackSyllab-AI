
import {
  useEffect,
  useRef,
  useState,
} from 'react';

import { GoogleLogin } from '@react-oauth/google';
import { Link, useNavigate } from 'react-router-dom';
import { Link2 } from 'lucide-react';

import PasswordInput from '../ui/PasswordInput';
import Button from '../ui/Button';

import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';
import { useTheme } from '../../context/useTheme';

import './GoogleAuth.css';


function GoogleAuth({
  disabled = false,
  onBusyChange,
}) {

  const { googleLogin, googleLink } = useAuth();
  const { showToast } = useToast();
  const { theme } = useTheme();

  const navigate = useNavigate();

  const containerRef = useRef(null);
  const requestInProgress = useRef(false);

  const [buttonWidth, setButtonWidth] = useState(300);

  const [credential, setCredential] = useState('');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');


  useEffect(() => {

    const element = containerRef.current;

    if (!element) return;

    const observer = new ResizeObserver(entries => {

      const width = entries[0].contentRect.width;

      setButtonWidth(
        Math.max(
          1,
          Math.min(400, Math.floor(width))
        )
      );
    });

    observer.observe(element);

    return () => observer.disconnect();

  }, []);


  function finishSignIn() {

    setCredential('');
    setPassword('');

    showToast(
      'Signed in successfully!',
      'success'
    );

    navigate('/dashboard', {
      replace: true,
    });
  }


  async function handleGoogleSuccess(response) {

    if (disabled || requestInProgress.current) {
      return;
    }

    if (!response.credential) {

      showToast(
        'Google sign-in could not be completed.',
        'error'
      );

      return;
    }

    requestInProgress.current = true;

    setSubmitting(true);
    onBusyChange?.(true);
    setErrorMessage('');

    let linkingRequired = false;

    try {

      await googleLogin(response.credential);

      finishSignIn();

    } catch (error) {

      if (
        error.status === 409 &&
        error.message === 'GOOGLE_LINK_REQUIRED'
      ) {

        setCredential(response.credential);
        linkingRequired = true;

      } else {

        showToast(
          error.message || 'Google sign-in failed.',
          'error'
        );
      }

    } finally {

      requestInProgress.current = false;
      setSubmitting(false);

      if (!linkingRequired) {
        onBusyChange?.(false);
      }
    }
  }


  async function handleLinkSubmit(event) {

    event.preventDefault();

    if (
      requestInProgress.current ||
      !credential ||
      !password
    ) {
      return;
    }

    requestInProgress.current = true;

    setSubmitting(true);
    setErrorMessage('');

    try {

      await googleLink(credential, password);

      finishSignIn();

    } catch (error) {

      setPassword('');

      if (error.status === 401) {

        setCredential('');
        onBusyChange?.(false);

        showToast(
          'Google sign-in expired. Please try again.',
          'error'
        );

      } else {

        setErrorMessage(
          error.message ||
          'Unable to connect your account.'
        );
      }

    } finally {

      requestInProgress.current = false;
      setSubmitting(false);
    }
  }


  function cancelLinking() {

    if (submitting) return;

    setCredential('');
    setPassword('');
    setErrorMessage('');

    onBusyChange?.(false);
  }


  return (

    <section
      className="google-auth"
      aria-label="Google authentication"
    >

      <div className="google-auth-divider">
        <span />
        <small>or</small>
        <span />
      </div>

      <div
        ref={containerRef}
        className="google-auth-button"
      >

        {!credential && !submitting && !disabled && (

          <GoogleLogin

            onSuccess={handleGoogleSuccess}

            onError={() => {
              showToast(
                'Google sign-in was unsuccessful. Please try again.',
                'error'
              );
            }}

            theme={
              theme === 'dark'
                ? 'filled_black'
                : 'outline'
            }

            size="large"
            shape="rectangular"
            text="continue_with"
            logo_alignment="left"
            width={buttonWidth}
            useOneTap={false}

          />

        )}

        {!credential && submitting && (

          <div
            className="google-auth-status"
            role="status"
          >
            Connecting to Google...
          </div>

        )}

        {!credential && disabled && !submitting && (

          <div className="google-auth-status">
            Please wait...
          </div>

        )}

      </div>


      {credential && (

        <div className="google-link-panel">

          <div className="google-link-icon">
            <Link2 size={24} />
          </div>

          <h2>Connect your Google account</h2>

          <p className="google-link-description">
            You already have a StackSyllab AI account.
            Confirm your existing StackSyllab AI password
            to connect Google and keep your learning progress.
          </p>

          <p className="google-link-notice">
            Do not enter your Google password here.
            This confirmation is only required when
            connecting your account.
          </p>

          <form
            className="google-link-form"
            onSubmit={handleLinkSubmit}
          >

            <PasswordInput
              label="StackSyllab AI password"
              placeholder="Enter your existing password"
              autoComplete="current-password"
              value={password}
              maxLength={128}
              onChange={event => {
                setPassword(event.target.value);
                setErrorMessage('');
              }}
              disabled={submitting}
              required
            />

            {errorMessage && (

              <p
                className="google-link-error"
                role="alert"
              >
                {errorMessage}
              </p>

            )}

            <Link
              className="google-link-reset"
              to="/forgot-password"
            >
              Forgot your StackSyllab AI password?
            </Link>

            <Button
              type="submit"
              loading={submitting}
              disabled={!password}
            >
              Connect and sign in
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={cancelLinking}
              disabled={submitting}
            >
              Cancel
            </Button>

          </form>

        </div>

      )}

    </section>
  );
}

export default GoogleAuth;
