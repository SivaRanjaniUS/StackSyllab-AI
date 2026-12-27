import './Toast.css';

const icons = {
  success: '✓',
  error: '!',
  warning: '⚠',
  info: 'i',
};

function Toast({ message, type, onClose }) {
  return (
    <div
      className={`toast toast--${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <span className="toast-icon" aria-hidden="true">
        {icons[type]}
      </span>

      <span className="toast-message">
        {message}
      </span>

      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}

export default Toast;