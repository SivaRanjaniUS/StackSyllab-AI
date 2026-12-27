import { useState, useEffect } from 'react';
import { ToastContext } from './ToastContext';
import Toast from '../components/common/Toast';

function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  function showToast(message, type = 'success') {
    setToast({ message, type });
  }

  function dismissToast() {
    setToast(null);
  }

  useEffect(() => {
    if (!toast || toast.type === 'error') return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={dismissToast}
        />
      )}
    </ToastContext.Provider>
  );
}

export default ToastProvider;