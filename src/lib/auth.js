export const getClientId = () => {
  return localStorage.getItem('etsy_client_id') || '';
};

const generateRandomString = (length) => {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let text = '';
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
};

const generateCodeChallenge = async (codeVerifier) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const base64Digest = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return base64Digest;
};

export const getRedirectUri = () => {
  let base = import.meta.env.BASE_URL;
  if (!base.endsWith('/')) base += '/';
  return window.location.origin + base + 'oauth/callback';
};

export const startAuthFlow = async () => {
  const codeVerifier = generateRandomString(128);
  const state = generateRandomString(32);
  
  localStorage.setItem('etsy_code_verifier', codeVerifier);
  localStorage.setItem('etsy_state', state);

  const codeChallenge = await generateCodeChallenge(codeVerifier);
  
  const scopes = ['listings_r', 'listings_w', 'shops_r', 'shops_w'].join(' ');

  const url = new URL('https://www.etsy.com/oauth/connect');
  url.searchParams.append('response_type', 'code');
  url.searchParams.append('client_id', getClientId());
  url.searchParams.append('redirect_uri', getRedirectUri());
  url.searchParams.append('scope', scopes);
  url.searchParams.append('state', state);
  url.searchParams.append('code_challenge', codeChallenge);
  url.searchParams.append('code_challenge_method', 'S256');

  window.location.href = url.toString();
};

export const exchangeCodeForToken = async (code, state) => {
  const savedState = localStorage.getItem('etsy_state');
  const codeVerifier = localStorage.getItem('etsy_code_verifier');

  if (savedState !== state) {
    throw new Error('State mismatch. Security verification failed.');
  }

  const response = await fetch('https://api.etsy.com/v3/public/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: getClientId(),
      redirect_uri: getRedirectUri(),
      code: code,
      code_verifier: codeVerifier
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error_description || 'Failed to exchange token');
  }

  const data = await response.json();
  
  localStorage.setItem('etsy_access_token', data.access_token);
  if (data.refresh_token) {
    localStorage.setItem('etsy_refresh_token', data.refresh_token);
  }
  
  // Cleanup
  localStorage.removeItem('etsy_code_verifier');
  localStorage.removeItem('etsy_state');
  
  return data;
};

export const getAccessToken = () => {
  return localStorage.getItem('etsy_access_token');
};

export const logout = () => {
  localStorage.removeItem('etsy_access_token');
  localStorage.removeItem('etsy_refresh_token');
  window.location.reload();
};
