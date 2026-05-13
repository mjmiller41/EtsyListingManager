import React, { useState, useRef } from 'react';
import { Image as ImageIcon, Trash2, Upload as UploadIcon, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { getMe, uploadListingImage } from '../lib/etsy';

const ImageManager = () => {
  const fileInputRef = useRef(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    const newImages = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      preview: URL.createObjectURL(file),
      listingId: '',
      rank: 1,
      status: 'pending', // 'pending', 'uploading', 'success', 'error'
      errorMsg: ''
    }));

    setImages(prev => [...prev, ...newImages]);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeImage = (id) => {
    setImages(prev => {
      const img = prev.find(i => i.id === id);
      if (img && img.preview) URL.revokeObjectURL(img.preview);
      return prev.filter(i => i.id !== id);
    });
  };

  const updateImageMeta = (id, field, value) => {
    setImages(prev => prev.map(img => 
      img.id === id ? { ...img, [field]: value } : img
    ));
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const handleUploadAll = async () => {
    // Validate
    const invalid = images.find(i => !i.listingId.trim() && i.status !== 'success');
    if (invalid) {
      alert("Please provide a Listing ID for all pending images.");
      return;
    }

    setLoading(true);
    setStatus('Fetching shop details...');
    
    try {
      const me = await getMe();
      if (!me.shop_id) throw new Error("No shop associated with your account.");

      setStatus('Uploading images...');
      
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (img.status === 'success') continue;

        updateImageMeta(img.id, 'status', 'uploading');
        
        try {
          await uploadListingImage(me.shop_id, img.listingId.trim(), img.file, {
            rank: parseInt(img.rank, 10) || 1,
            overwrite: true
          });
          updateImageMeta(img.id, 'status', 'success');
        } catch (err) {
          updateImageMeta(img.id, 'status', 'error');
          updateImageMeta(img.id, 'errorMsg', err.message);
        }

        // Rate limit protection
        await sleep(300);
      }

      setStatus('Upload process finished.');
    } catch (err) {
      alert(`Error: ${err.message}`);
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = images.filter(i => i.status === 'pending').length;

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <h1 style={{ marginBottom: '1rem' }}>Image Manager</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Select local images, assign them to specific Listing IDs, and bulk upload them to your Etsy shop.
      </p>

      <div style={{ marginBottom: '2rem', display: 'flex', gap: '1rem' }}>
        <button 
          className="btn btn-secondary" 
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
        >
          <ImageIcon size={18} /> Select Images
        </button>
        <input 
          type="file" 
          multiple 
          accept="image/jpeg, image/png, image/gif"
          ref={fileInputRef}
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        
        {images.length > 0 && (
          <button 
            className="btn btn-primary" 
            onClick={handleUploadAll}
            disabled={loading || pendingCount === 0}
          >
            {loading ? <Loader className="spin" size={18} /> : <UploadIcon size={18} />} 
            {loading ? 'Uploading...' : `Upload ${pendingCount} Pending Images`}
          </button>
        )}
      </div>

      {status && (
        <div style={{ marginBottom: '1rem', color: 'var(--primary)', fontWeight: '500' }}>
          {status}
        </div>
      )}

      {images.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem', borderStyle: 'dashed', borderWidth: '2px', borderColor: 'var(--border-color)' }}>
          <p style={{ color: 'var(--text-muted)' }}>No images selected. Click "Select Images" to begin.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1.5rem' }}>
          {images.map((img) => (
            <div key={img.id} className="glass-card" style={{ position: 'relative', overflow: 'hidden', padding: 0 }}>
              <img 
                src={img.preview} 
                alt="Preview" 
                style={{ width: '100%', height: '180px', objectFit: 'cover', borderBottom: '1px solid var(--border-color)' }}
              />
              
              <div style={{ padding: '1rem' }}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Listing ID</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. 123456789" 
                    value={img.listingId}
                    onChange={(e) => updateImageMeta(img.id, 'listingId', e.target.value)}
                    disabled={loading || img.status === 'success'}
                    style={{ padding: '0.5rem' }}
                  />
                </div>
                
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Rank (1-10)</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="10"
                    className="input-field" 
                    value={img.rank}
                    onChange={(e) => updateImageMeta(img.id, 'rank', e.target.value)}
                    disabled={loading || img.status === 'success'}
                    style={{ padding: '0.5rem' }}
                  />
                </div>

                {img.status === 'success' && (
                  <div style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                    <CheckCircle size={14} /> Uploaded
                  </div>
                )}
                {img.status === 'error' && (
                  <div style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                    <AlertCircle size={14} /> {img.errorMsg}
                  </div>
                )}
                {img.status === 'uploading' && (
                  <div style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                    <Loader size={14} className="spin" /> Uploading...
                  </div>
                )}
              </div>

              {img.status !== 'success' && !loading && (
                <button 
                  onClick={() => removeImage(img.id)}
                  style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}} />
    </div>
  );
};

export default ImageManager;
