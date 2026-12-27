import { useId } from 'react';
import './Input.css';

function Input({
  label,
  error,
  helperText,
  id,
  required = false,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const descriptionId = `${inputId}-description`;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={inputId}>
          {label}
          {required && (
            <span className="required-mark"> *</span>
          )}
        </label>
      )}

      <input
        {...props}
        id={inputId}
        required={required}
        className={`ui-input ${error ? 'ui-input--error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error || helperText
            ? descriptionId
            : undefined
        }
      />

      {(error || helperText) && (
        <span
          id={descriptionId}
          className={
            error ? 'field-error' : 'field-helper'
          }
        >
          {error || helperText}
        </span>
      )}
    </div>
  );
}

export default Input;