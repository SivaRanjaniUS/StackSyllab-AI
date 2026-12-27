import './OptionGroup.css';

function OptionGroup({
  label,
  description,
  options,
  value,
  onChange,
  multiple = false,
}) {
  function isSelected(optionValue) {
    return multiple
      ? value.includes(optionValue)
      : value === optionValue;
  }

  function selectOption(optionValue) {
    if (!multiple) {
      onChange(optionValue);
      return;
    }

    if (value.includes(optionValue)) {
      onChange(
        value.filter(item => item !== optionValue)
      );
    } else {
      onChange([...value, optionValue]);
    }
  }

  return (
    <fieldset className="option-group">

      <legend>{label}</legend>

      {description && (
        <p className="option-description">
          {description}
        </p>
      )}

      <div className="option-list">

        {options.map(option => (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected(option.value)}
            className={`option-item ${
              isSelected(option.value)
                ? 'option-item--selected'
                : ''
            }`}
            onClick={() => selectOption(option.value)}
          >
            <span className="option-label">
              {isSelected(option.value) && (
                <span aria-hidden="true">✓ </span>
              )}

              {option.label}
            </span>

            {option.description && (
              <span className="option-detail">
                {option.description}
              </span>
            )}
          </button>
        ))}

      </div>

    </fieldset>
  );
}

export default OptionGroup;