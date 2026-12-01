'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getErrorMessage } from '@/lib/api/client';
import { login, signUp } from '@/lib/api/login';
import { buttonClassName, inputClassName, panelClassName } from '@/lib/styles';
import { passwordError, saveToken, saveUsername, usernameError } from '@/lib/username';

/**
 * Login page for user authentication
 *
 * @author Anton, Kerem, Katarina, Caroline, Elias, Nicoleta
 */

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  async function signIn() {
    setError(null);
    setIsSubmitting(true);

    const validationError = usernameError(username) ?? passwordError(password);
    if (validationError) {
      setError(validationError);
      setIsSubmitting(false);
      return;
    }

    try {
      const result = isSignUp
        ? await signUp({ username, password })
        : await login({ username, password });
      saveUsername(result.username);
      saveToken(result.token);
      router.push('/main-menu');
    } catch (loginError) {
      setError(getErrorMessage(loginError, isSignUp ? 'Sign up failed' : 'Login failed'));
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center p-6">
      <h1 className="mb-6 text-center text-3xl font-bold">{isSignUp ? 'Sign up' : 'Login'}</h1>

      <div className={`${panelClassName} w-full`}>
        <form
          className="w-full space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void signIn();
          }}
        >
          <div>
            <label className="mb-1 block" htmlFor="username">
              Username
            </label>

            <input
              className={inputClassName}
              id="username"
              maxLength={16}
              minLength={3}
              onChange={(event) => setUsername(event.target.value)}
              required
              type="text"
              value={username}
            />
          </div>

          <div>
            <label className="mb-1 block" htmlFor="password">
              Password
            </label>

            <input
              className={inputClassName}
              id="password"
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>

          {error ? (
            <p className="font-semibold text-amber" role="alert">
              {error}
            </p>
          ) : null}

          <button className={buttonClassName} disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Please wait...' : isSignUp ? 'Sign up' : 'Login'}
          </button>
        </form>

        <button
          className="mt-2 block underline"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setError(null);
          }}
          type="button"
        >
          {isSignUp ? 'Already have an account? Log in' : 'No account yet? Sign up'}
        </button>
      </div>
    </main>
  );
}
