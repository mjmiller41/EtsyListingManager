import { getAccessToken, getClientId } from './auth';

const BASE_URL = 'https://api.etsy.com/v3/application';

const fetchEtsy = async (endpoint, options = {}) => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated');

  const headers = {
    'x-api-key': getClientId(),
    'Authorization': `Bearer ${token}`,
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.error_description || `API Request failed: ${response.statusText}`);
  }

  return response.json();
};

export const getMe = async () => {
  return fetchEtsy('/users/me');
};

export const getActiveListings = async (shopId) => {
  let listings = [];
  let offset = 0;
  const limit = 100;
  let hasMore = true;

  while (hasMore) {
    const data = await fetchEtsy(`/shops/${shopId}/listings/active?limit=${limit}&offset=${offset}`);
    if (data.results && data.results.length > 0) {
      listings = listings.concat(data.results);
      if (listings.length < data.count && data.results.length === limit) {
        offset += limit;
      } else {
        hasMore = false;
      }
    } else {
      hasMore = false;
    }
  }

  return listings;
};

const buildFormData = (data) => {
  const formData = new URLSearchParams();
  for (const key in data) {
    if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
      if (Array.isArray(data[key])) {
        data[key].forEach(val => formData.append(key, val));
      } else {
        formData.append(key, data[key]);
      }
    }
  }
  return formData.toString();
};

export const updateListing = async (shopId, listingId, data) => {
  return fetchEtsy(`/shops/${shopId}/listings/${listingId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: buildFormData(data)
  });
};

export const createDraftListing = async (shopId, data) => {
  return fetchEtsy(`/shops/${shopId}/listings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: buildFormData(data)
  });
};

export const uploadListingImage = async (shopId, listingId, file, imageOptions = {}) => {
  const formData = new FormData();
  formData.append('image', file);
  
  if (imageOptions.rank) formData.append('rank', imageOptions.rank);
  if (imageOptions.overwrite) formData.append('overwrite', imageOptions.overwrite);
  if (imageOptions.alt_text) formData.append('alt_text', imageOptions.alt_text);

  return fetchEtsy(`/shops/${shopId}/listings/${listingId}/images`, {
    method: 'POST',
    body: formData
    // Note: Do not set Content-Type header. The browser will automatically set it to multipart/form-data with the correct boundary.
  });
};
