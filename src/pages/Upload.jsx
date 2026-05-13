import React, { useState, useRef } from 'react';
import { Upload as UploadIcon, FileSpreadsheet, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import Papa from 'papaparse';
import { getMe, updateListing, createDraftListing } from '../lib/etsy';

const Upload = () => {
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState(null);
  const [results, setResults] = useState({ success: 0, errors: [] });

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setLoading(true);
    setStatus('Parsing CSV...');
    setResults({ success: 0, errors: [] });

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data;
        setTotal(rows.length);
        
        try {
          setStatus('Fetching shop details...');
          const me = await getMe();
          if (!me.shop_id) throw new Error("No shop associated with your account.");

          setStatus('Processing listings...');
          let successCount = 0;
          let errorList = [];

          for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            setProgress(i + 1);

            try {
              // Extract fields. Treat missing values as undefined.
              const data = { ...row };
              const listingId = data.listing_id;
              delete data.listing_id; // Remove it from the update payload

              // Convert arrays from strings if necessary
              if (data.tags) data.tags = data.tags.split(',').map(s => s.trim());
              if (data.materials) data.materials = data.materials.split(',').map(s => s.trim());

              if (listingId) {
                // Update existing
                await updateListing(me.shop_id, listingId, data);
              } else {
                // Create new draft
                await createDraftListing(me.shop_id, data);
              }
              successCount++;
            } catch (err) {
              errorList.push(`Row ${i + 1} (${row.title || 'Unknown'}): ${err.message}`);
            }

            // Simple rate limit protection (Etsy allows 10/sec, we do ~5/sec)
            await sleep(200);
          }

          setResults({ success: successCount, errors: errorList });
          setStatus(errorList.length === 0 ? 'Upload completed successfully!' : 'Upload completed with some errors.');
        } catch (err) {
          setResults(prev => ({ ...prev, errors: [...prev.errors, err.message] }));
          setStatus('Upload failed.');
        } finally {
          setLoading(false);
          // Reset file input
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      },
      error: (err) => {
        setResults(prev => ({ ...prev, errors: [...prev.errors, `CSV Parsing Error: ${err.message}`] }));
        setStatus('Failed to parse CSV.');
        setLoading(false);
      }
    });
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <h1 style={{ marginBottom: '1rem' }}>Bulk Upload</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Import a CSV file to update existing listings or create new ones. If a row includes a `listing_id`, it will be updated. Otherwise, a new draft listing will be created.
      </p>

      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', textAlign: 'center', borderStyle: 'dashed', borderWidth: '2px', borderColor: 'var(--border-color)', position: 'relative' }}>
        <input 
          type="file" 
          accept=".csv" 
          ref={fileInputRef}
          onChange={handleFileUpload}
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: loading ? 'not-allowed' : 'pointer' }}
          disabled={loading}
        />
        <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '1.5rem', borderRadius: '50%', marginBottom: '1.5rem', pointerEvents: 'none' }}>
          {loading ? <Loader size={48} color="var(--primary)" className="spin" style={{ animation: 'spin 2s linear infinite' }} /> : <FileSpreadsheet size={48} color="var(--primary)" />}
        </div>
        <h3 style={{ marginBottom: '0.5rem', pointerEvents: 'none' }}>Select CSV File</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', maxWidth: '400px', pointerEvents: 'none' }}>
          Drag and drop your modified CSV file here, or click to browse.
        </p>
        
        {loading && (
          <div style={{ width: '100%', maxWidth: '300px', marginTop: '1rem' }}>
            <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>
              {status} ({progress} / {total})
            </p>
            <div style={{ width: '100%', height: '6px', background: 'var(--bg-base)', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{ width: `${total > 0 ? (progress / total) * 100 : 0}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.3s' }}></div>
            </div>
          </div>
        )}
      </div>

      {!loading && (results.success > 0 || results.errors.length > 0) && (
        <div style={{ marginTop: '2rem' }}>
          <h3>Results</h3>
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-sm)' }}>
              <CheckCircle size={20} /> Successfully processed {results.success} listings.
            </div>
            
            {results.errors.length > 0 && (
              <div style={{ color: '#ef4444', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontWeight: '500' }}>
                  <AlertCircle size={20} /> {results.errors.length} errors encountered:
                </div>
                <ul style={{ paddingLeft: '1.5rem', fontSize: '0.9rem', maxHeight: '150px', overflowY: 'auto' }}>
                  {results.errors.map((err, idx) => (
                    <li key={idx} style={{ marginBottom: '0.25rem' }}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}} />
    </div>
  );
};

export default Upload;
