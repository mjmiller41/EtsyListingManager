import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Download from './pages/Download';
import Upload from './pages/Upload';
import ImageManager from './pages/ImageManager';
import OAuthCallback from './pages/OAuthCallback';

function App() {
  return (
    <BrowserRouter basename="/EtsyListingManager">
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="download" element={<Download />} />
          <Route path="upload" element={<Upload />} />
          <Route path="images" element={<ImageManager />} />
          <Route path="oauth/callback" element={<OAuthCallback />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
