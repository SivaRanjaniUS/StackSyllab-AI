import { useState } from 'react';

import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  LogOut,
} from 'lucide-react';

import Card from '../ui/Card';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';

import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';

import {
  updateAccountDetails,
  changePassword,
} from '../../services/settingsService';


const EMPTY_PASSWORDS = {
  current_password: '',
  new_password: '',
  confirm_password: '',
};


function PasswordField({
  label,
  id,
  value,
  onChange,
  autoComplete,
  disabled,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="settings-field">

      <label htmlFor={id}>
        {label}
      </label>

      <div className="settings-password-field">

        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={event =>
            onChange(event.target.value)
          }
          autoComplete={autoComplete}
          maxLength={128}
          disabled={disabled}
          required
        />

        <button
          type="button"
          className="settings-password-toggle"
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          onClick={() => setVisible(previous => !previous)}
          disabled={disabled}
        >
          {visible ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>

      </div>

    </div>
  );
}


function AccountSettings() {
  const {
    user,
    token,
    updateUser,
    logout,
  } = useAuth();

  const { showToast } = useToast();

  const [name, setName] = useState(user.name);

  const [passwords, setPasswords] = useState(
    EMPTY_PASSWORDS
  );

  const [savingAccount, setSavingAccount] =
    useState(false);

  const [changingPassword, setChangingPassword] =
    useState(false);

  const [confirmSignOut, setConfirmSignOut] =
    useState(false);

  const [confirmPasswordChange, setConfirmPasswordChange] =
    useState(false);

  const busy = savingAccount || changingPassword;

  const nameChanged = name.trim() !== user.name;


  function handleError(error, fallbackMessage) {
    if (error.status === 401 || error.status === 403) {
      logout();

      showToast(
        'Please sign in again.',
        'warning'
      );

      return;
    }

    showToast(
      error.message || fallbackMessage,
      'error'
    );
  }


  async function handleAccountSubmit(event) {
    event.preventDefault();

    if (busy || !nameChanged) return;

    const cleanedName = name.trim();

    if (
      cleanedName.length < 2 ||
      cleanedName.length > 100
    ) {
      showToast(
        'Enter a name between 2 and 100 characters.',
        'warning'
      );

      return;
    }

    setSavingAccount(true);

    try {
      const updatedAccount = await updateAccountDetails(
        { name: cleanedName },
        token
      );

      updateUser(updatedAccount);
      setName(updatedAccount.name);

      showToast(
        'Your account details have been updated.',
        'success'
      );

    } catch (error) {
      handleError(
        error,
        'Unable to update your account.'
      );

    } finally {
      setSavingAccount(false);
    }
  }


  function updatePasswordField(field, value) {
    setPasswords(previous => ({
      ...previous,
      [field]: value,
    }));
  }


  function handlePasswordSubmit(event) {
    event.preventDefault();

    if (busy) return;

    if (!passwords.current_password) {
      showToast(
        'Enter your current password.',
        'warning'
      );

      return;
    }

    if (
      passwords.new_password.length < 8 ||
      passwords.new_password.length > 128
    ) {
      showToast(
        'Your new password must contain 8 to 128 characters.',
        'warning'
      );

      return;
    }

    if (
      passwords.current_password ===
      passwords.new_password
    ) {
      showToast(
        'Choose a password different from your current password.',
        'warning'
      );

      return;
    }

    if (
      passwords.new_password !==
      passwords.confirm_password
    ) {
      showToast(
        'Your new passwords do not match.',
        'warning'
      );

      return;
    }

    setConfirmPasswordChange(true);
  }


  async function handlePasswordChange() {
    if (busy) return;

    setConfirmPasswordChange(false);
    setChangingPassword(true);

    try {
      await changePassword(
        {
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        },
        token
      );

      setPasswords(EMPTY_PASSWORDS);

      logout();

      showToast(
        'Password changed successfully. Sign in with your new password.',
        'success'
      );

    } catch (error) {
      handleError(
        error,
        'Unable to change your password.'
      );

    } finally {
      setChangingPassword(false);
    }
  }


  return (
    <div className="settings-section-stack">

      {/* Personal information */}

      <Card>

        <div className="settings-card-heading">

          <div className="settings-card-icon">
            <UserRound size={22} aria-hidden="true" />
          </div>

          <div>
            <h2>Personal information</h2>

            <p>
              Manage your basic account details.
            </p>
          </div>

        </div>

        <form
          className="settings-form"
          onSubmit={handleAccountSubmit}
        >

          <div className="settings-field">

            <label htmlFor="account-name">
              Full name
            </label>

            <input
              id="account-name"
              type="text"
              value={name}
              onChange={event =>
                setName(event.target.value)
              }
              autoComplete="name"
              maxLength={100}
              disabled={busy}
              required
            />

          </div>

          <div className="settings-field">

            <label htmlFor="account-email">
              Email address
            </label>

            <input
              id="account-email"
              type="email"
              value={user.email}
              autoComplete="email"
              aria-describedby="account-email-note"
              readOnly
            />

            <p
              id="account-email-note"
              className="settings-field-note"
            >
              Your registered email address cannot
              currently be changed.
            </p>

          </div>

          <div className="settings-form-actions">

            <Button
              variant="secondary"
              onClick={() => setName(user.name)}
              disabled={busy || !nameChanged}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={savingAccount}
              disabled={busy || !nameChanged}
            >
              Save changes
            </Button>

          </div>

        </form>

      </Card>


      {/* Password management */}

      <Card>

        <div className="settings-card-heading">

          <div className="settings-card-icon">
            <LockKeyhole size={22} aria-hidden="true" />
          </div>

          <div>
            <h2>Change password</h2>

            <p>
              Keep your account secure with a strong
              password.
            </p>
          </div>

        </div>

        <form
          className="settings-form"
          onSubmit={handlePasswordSubmit}
        >

          <PasswordField
            id="current-password"
            label="Current password"
            value={passwords.current_password}
            autoComplete="current-password"
            disabled={busy}
            onChange={value =>
              updatePasswordField(
                'current_password',
                value
              )
            }
          />

          <PasswordField
            id="new-password"
            label="New password"
            value={passwords.new_password}
            autoComplete="new-password"
            disabled={busy}
            onChange={value =>
              updatePasswordField(
                'new_password',
                value
              )
            }
          />

          <p className="settings-field-note">
            Use at least 8 characters and choose a
            password you do not use elsewhere.
          </p>

          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            value={passwords.confirm_password}
            autoComplete="new-password"
            disabled={busy}
            onChange={value =>
              updatePasswordField(
                'confirm_password',
                value
              )
            }
          />

          <div className="settings-information">
            <LockKeyhole size={18} aria-hidden="true" />

            <p>
              For your security, you will be signed out
              of this session after changing your
              password.
            </p>
          </div>

          <div className="settings-form-actions">

            <Button
              variant="secondary"
              disabled={
                busy ||
                !Object.values(passwords).some(Boolean)
              }
              onClick={() =>
                setPasswords(EMPTY_PASSWORDS)
              }
            >
              Clear
            </Button>

            <Button
              type="submit"
              loading={changingPassword}
              disabled={
                busy ||
                !passwords.current_password ||
                !passwords.new_password ||
                !passwords.confirm_password
              }
            >
              Change password
            </Button>

          </div>

        </form>

      </Card>


      {/* Sign out */}

      <Card>

        <div className="settings-signout-row">

          <div className="settings-card-heading">

            <div className="settings-card-icon">
              <LogOut size={22} aria-hidden="true" />
            </div>

            <div>
              <h2>Sign out</h2>

              <p>
                End your current session.
                Your saved learning content and
                progress will remain available.
              </p>
            </div>

          </div>

          <Button
            variant="secondary"
            className="settings-signout-button"
            disabled={busy}
            onClick={() => setConfirmSignOut(true)}
          >
            <LogOut size={17} aria-hidden="true" />
            Sign out
          </Button>

        </div>

      </Card>


      <ConfirmModal
        open={confirmSignOut}
        title="Sign out?"
        message="Your saved lessons and learning progress will be here when you return."
        confirmText="Sign out"
        cancelText="Stay signed in"
        onConfirm={() => {
          setConfirmSignOut(false);
          logout();
        }}
        onCancel={() => setConfirmSignOut(false)}
      />


      <ConfirmModal
        open={confirmPasswordChange}
        title="Change your password?"
        message="You will be signed out of this session and will need to sign in with your new password."
        confirmText="Change password"
        cancelText="Cancel"
        onConfirm={handlePasswordChange}
        onCancel={() =>
          setConfirmPasswordChange(false)
        }
      />

    </div>
  );
}

export default AccountSettings;