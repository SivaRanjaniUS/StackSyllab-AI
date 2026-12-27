import { useState } from 'react';
import Input from './Input';
import './PasswordInput.css';

function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
      />

      <button
        type="button"
        className="password-toggle"
        aria-label={
          visible ? 'Hide password' : 'Show password'
        }
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

export default PasswordInput;