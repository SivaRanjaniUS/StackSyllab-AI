import './Button.css';

function Button({
  children,
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      className={`ui-button ui-button--${variant} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading}
    >
      {loading ? (
        <>
          <span
            className="button-spinner"
            aria-hidden="true"
          />
          Please wait...
        </>
      ) : children}
    </button>
  );
}

export default Button;