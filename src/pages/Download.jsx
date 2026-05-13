import React, { useState } from 'react';
import { Download as DownloadIcon, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { getMe, getActiveListings } from '../lib/etsy';
import Papa from 'papaparse';

const Download = () => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  const handleDownload = async () => {
    try {
      setLoading(true);
      setError(null);
      setStatus('Fetching shop details...');

      // 1. Get authenticated user's shop ID
      const me = await getMe();
      if (!me.shop_id) {
        throw new Error("No shop associated with your account.");
      }

      setStatus(`Fetching active listings...`);
      
      // 2. Fetch all active listings
      const listings = await getActiveListings(me.shop_id);
      
      if (listings.length === 0) {
        throw new Error("No active listings found in your shop.");
      }

      setStatus(`Formatting ${listings.length} listings to CSV...`);

      // 3. Flatten listings for CSV format
      const flattenedListings = listings.map(listing => ({
        listing_id: listing.listing_id,
        title: listing.title,
        description: listing.description,
        price: listing.price?.amount ? (listing.price.amount / listing.price.divisor).toFixed(2) : '',
        currency_code: listing.price?.currency_code || '',
        quantity: listing.quantity,
        state: listing.state,
        url: listing.url,
        tags: listing.tags ? listing.tags.join(',') : '',
        materials: listing.materials ? listing.materials.join(',') : '',
        listing_type: listing.listing_type,
        who_made: listing.who_made,
        when_made: listing.when_made,
        is_supply: listing.is_supply ? 'true' : 'false',
        shipping_profile_id: listing.shipping_profile_id || '',
        // Add more fields as needed for bulk edits
      }));

      // 4. Generate CSV
      const csv = Papa.unparse(flattenedListings);

      // 5. Trigger download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `etsy_active_listings_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setStatus(`Successfully exported ${listings.length} listings!`);
    } catch (err) {
      console.error(err);
      setError(err.message || 'An error occurred during export.');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <h1 style={{ marginBottom: '1rem' }}>Bulk Download</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Export your active Etsy listings to a CSV file. You can edit this file in Excel or Google Sheets, then upload it back to make bulk updates.
      </p>

      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', textAlign: 'center' }}>
        <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '1.5rem', borderRadius: '50%', marginBottom: '1.5rem' }}>
          <DownloadIcon size={48} color="var(--primary)" />
        </div>
        <h3 style={{ marginBottom: '0.5rem' }}>Export Active Listings</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', maxWidth: '400px' }}>
          Click the button below to fetch all your currently active listings and generate a CSV file for editing.
        </p>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444', marginBottom: '1.5rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }}>
            <AlertCircle size={20} /> {error}
          </div>
        )}

        {status && !error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', marginBottom: '1.5rem' }}>
            <CheckCircle size={20} /> {status}
          </div>
        )}

        <button 
          className="btn btn-primary" 
          onClick={handleDownload} 
          disabled={loading}
          style={{ minWidth: '200px' }}
        >
          {loading ? (
            <><Loader className="spin" size={18} style={{ animation: 'spin 2s linear infinite' }} /> Processing...</>
          ) : (
            <><DownloadIcon size={18} /> Download CSV</>
          )}
        </button>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}} />
    </div>
  );
};

export default Download;
