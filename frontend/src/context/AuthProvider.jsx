
import { useEffect, useState, useCallback } from 'react';

import { AuthContext } from './AuthContext';

import {
  loginUser,
  registerUser,
  getCurrentUser,
  loginWithGoogle,
  linkGoogleAccount,
} from '../services/authService';

const TOKEN_KEY = 'stacksyllab-access-token';

function AuthProvider({ children }) {

  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY)
  );

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(
    () => Boolean(sessionStorage.getItem(TOKEN_KEY))
  );

  useEffect(() => {

    let active = true;

    const savedToken = sessionStorage.getItem(TOKEN_KEY);

    if (!savedToken) {
      return;
    }

    getCurrentUser(savedToken)
      .then(data => {
        if (active) {
          setUser(data);
        }
      })
      .catch(() => {
        if (active) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };

  }, []);


  function saveSession(data) {

    sessionStorage.setItem(
      TOKEN_KEY,
      data.access_token
    );

    setToken(data.access_token);
    setUser(data.user);

    return data.user;
  }


  async function login(credentials) {

    const data = await loginUser(credentials);

    return saveSession(data);
  }


  async function googleLogin(credential) {

    const data = await loginWithGoogle(credential);

    return saveSession(data);
  }


  async function googleLink(credential, password) {

    const data = await linkGoogleAccount(
      credential,
      password
    );

    return saveSession(data);
  }


  async function register(data) {
    return registerUser(data);
  }


  const updateUser = useCallback((updatedUser) => {

    setUser(previousUser => {

      if (
        !previousUser ||
        previousUser.id !== updatedUser.id
      ) {
        return previousUser;
      }

      return {
        ...previousUser,
        ...updatedUser,
      };
    });

  }, []);


  const logout = useCallback(() => {

    sessionStorage.removeItem(TOKEN_KEY);

    setToken(null);
    setUser(null);

  }, []);


  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        googleLogin,
        googleLink,
        register,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
