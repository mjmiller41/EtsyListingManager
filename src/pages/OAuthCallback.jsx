import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { exchangeCodeForToken } from '../lib/auth';

const OAuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      setError(`Etsy returned an error: ${searchParams.get('error_description') || errorParam}`);
      return;
    }

    if (code && state) {
      exchangeCodeForToken(code, state)
        .then(() => {
          navigate('/', { replace: true });
        })
        .catch(err => {
          console.error(err);
          setError(err.message);
        });
    } else {
      setError('Invalid callback parameters');
    }
  }, [searchParams, navigate]);

  return (
    <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', marginTop: '4rem' }}>
      <h2>Authenticating with Etsy...</h2>
      {error ? (
        <div style={{ color: '#ef4444', marginTop: '1rem' }}>
          <p>Authentication Failed</p>
          <p>{error}</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/')}>
            Return to Dashboard
          </button>
        </div>
      ) : (
        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Please wait while we securely log you in.</p>
      )}
    </div>
  );
};

export default OAuthCallback;
