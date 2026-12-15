// Real Google Identity Services (GIS) OAuth 2.0 helper for static SPA & localhost.
// Supports both popup flow (desktop) and full-page OAuth redirect fallback (mobile / iframe / popup blockers).

const GOOGLE_CLIENT_ID_STORAGE_KEY = 'evenly_google_client_id';
const GOOGLE_OAUTH_REDIRECT_TOKEN_KEY = 'evenly_google_redirect_token';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

export interface GoogleUserProfile {
  sub: string;
  name: string;
  email: string;
  picture?: string;
  email_verified?: boolean;
}

interface TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          disableAutoSelect?: () => void;
        };
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: TokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getGoogleClientId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  if (envId) return envId;
  if (typeof window === 'undefined') return '';
  return (localStorage.getItem(GOOGLE_CLIENT_ID_STORAGE_KEY) || '').trim();
}

export function isEnvGoogleClientId(): boolean {
  return Boolean((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim());
}

export function saveGoogleClientId(clientId: string): string {
  const trimmed = clientId.trim();
  if (!trimmed || !trimmed.endsWith('.apps.googleusercontent.com')) {
    throw new Error('Please enter a valid Google Web Client ID ending in .apps.googleusercontent.com');
  }
  localStorage.setItem(GOOGLE_CLIENT_ID_STORAGE_KEY, trimmed);
  return trimmed;
}

export function clearSavedGoogleClientId(): void {
  localStorage.removeItem(GOOGLE_CLIENT_ID_STORAGE_KEY);
}

/**
 * Extracts Google OAuth2 access_token when Google redirects back to the app (`#access_token=...`)
 * before HashRouter treats `#access_token=...` as a broken route.
 */
export function captureGoogleRedirectHash(): void {
  if (typeof window === 'undefined') return;
  const rawHash = window.location.hash || '';
  if (!rawHash.includes('access_token=')) return;

  const params = new URLSearchParams(rawHash.replace(/^#/, ''));
  const accessToken = params.get('access_token');
  if (!accessToken) return;

  sessionStorage.setItem(GOOGLE_OAUTH_REDIRECT_TOKEN_KEY, accessToken);
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/login`);
}

export async function consumePendingGoogleRedirectProfile(): Promise<GoogleUserProfile | null> {
  if (typeof window === 'undefined') return null;
  const token = sessionStorage.getItem(GOOGLE_OAUTH_REDIRECT_TOKEN_KEY);
  if (!token) return null;
  sessionStorage.removeItem(GOOGLE_OAUTH_REDIRECT_TOKEN_KEY);
  return fetchGoogleProfile(token);
}

export function startGoogleRedirectSignIn(overrideClientId?: string): void {
  const clientId = (overrideClientId || getGoogleClientId()).trim();
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID_MISSING');
  }
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'token');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('prompt', 'select_account');
  // Break out of Phone View iframe cleanly if invoked inside preview frame
  if (window.top && window.top !== window.self) {
    window.top.location.href = authUrl.toString();
  } else {
    window.location.href = authUrl.toString();
  }
}

async function fetchGoogleProfile(accessToken: string): Promise<GoogleUserProfile> {
  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!userInfoRes.ok) {
    throw new Error('Signed in with Google, but could not fetch your Google profile.');
  }

  const profile = (await userInfoRes.json()) as Partial<GoogleUserProfile>;
  if (!profile.email || !profile.sub) {
    throw new Error('Google profile response was missing required email or user ID.');
  }

  return {
    sub: profile.sub,
    name: profile.name || profile.email.split('@')[0],
    email: profile.email,
    picture: profile.picture,
    email_verified: profile.email_verified,
  };
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser environment.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      let checks = 0;
      const timer = window.setInterval(() => {
        checks += 1;
        if (window.google?.accounts?.oauth2) {
          window.clearInterval(timer);
          resolve();
        } else if (checks > 40) {
          window.clearInterval(timer);
          reject(new Error('Google Identity Services did not finish loading. Check network or popup blocker settings.'));
        }
      }, 150);
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2) {
        resolve();
      } else {
        reject(new Error('Google OAuth client failed to initialize.'));
      }
    };
    script.onerror = () => {
      reject(new Error('Could not load Google Sign-In script (accounts.google.com). Check your internet connection.'));
    };
    document.head.appendChild(script);
  });
}

export async function signInWithGoogleAccount(overrideClientId?: string): Promise<GoogleUserProfile> {
  const clientId = (overrideClientId || getGoogleClientId()).trim();
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID_MISSING');
  }

  // Inside Phone View iframe, redirect top frame cleanly instead of failing on cross-origin iframe popup blocking
  if (typeof window !== 'undefined' && window.top !== window.self) {
    startGoogleRedirectSignIn(clientId);
    return new Promise<GoogleUserProfile>(() => {});
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth2 client is unavailable.');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || `Google Sign-In failed: ${response.error}`));
          return;
        }
        if (!response.access_token) {
          reject(new Error('Google Sign-In did not return an access token.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err) => {
        reject(
          new Error(
            err?.type === 'popup_closed'
              ? 'Google Sign-In popup was closed before completing login.'
              : err?.message || 'Google Sign-In popup was blocked or cancelled.'
          )
        );
      },
    });

    client.requestAccessToken({ prompt: 'select_account' });
  });

  return fetchGoogleProfile(accessToken);
}

export function revokeGoogleSessionHint(): void {
  try {
    window.google?.accounts?.id?.disableAutoSelect?.();
  } catch {
    // Ignore if GIS isn't loaded
  }
}
