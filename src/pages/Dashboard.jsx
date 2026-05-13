import React, { useState, useEffect } from 'react';
import { Key, CheckCircle, LogOut } from 'lucide-react';
import { startAuthFlow, getAccessToken, logout, getClientId } from '../lib/auth';

const Dashboard = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [clientId, setClientId] = useState('');

  useEffect(() => {
    setIsAuthenticated(!!getAccessToken());
    setClientId(getClientId());
  }, []);

  const handleConnect = () => {
    if (!clientId.trim()) {
      alert("Please enter your Etsy Keystring (Client ID)");
      return;
    }
    localStorage.setItem('etsy_client_id', clientId.trim());
    startAuthFlow();
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <h1 style={{ marginBottom: '1rem' }}>Welcome to Etsy Listing Manager</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Manage your Etsy listings efficiently. Bulk download your current active listings to CSV, modify them in your favorite spreadsheet editor, and upload the changes back to Etsy. You can also associate local image files with your listings.
      </p>

      <div className="glass-card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Key size={20} color="var(--primary)" /> API Setup
        </h3>
        
        {isAuthenticated ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', marginBottom: '1.5rem', fontWeight: '500' }}>
              <CheckCircle size={20} /> Successfully connected to Etsy
            </div>
            <button className="btn btn-secondary" onClick={logout}>
              <LogOut size={18} /> Disconnect
            </button>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              To use this application, you will need to authenticate with Etsy using OAuth 2.0.
            </p>
            
            <div className="input-group">
              <label className="input-label">Etsy Keystring (Client ID)</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder=""
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
              />
            </div>
            
            <button className="btn btn-primary" onClick={handleConnect}>
              Connect to Etsy
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
