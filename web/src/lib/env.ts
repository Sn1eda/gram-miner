const raw = import.meta.env;

const twaReturnUrl = raw.VITE_TWA_RETURN_URL?.trim();

export const env = {
  apiUrl: (raw.VITE_API_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, ''),
  devUser: /^\d+$/.test(raw.VITE_DEV_USER?.trim() ?? '') ? raw.VITE_DEV_USER!.trim() : null,
  devStartParam: raw.VITE_DEV_START_PARAM?.trim() || null,
  manifestUrl: raw.VITE_TONCONNECT_MANIFEST_URL?.trim() || `${location.origin}${import.meta.env.BASE_URL}tonconnect-manifest.json`,
  twaReturnUrl: twaReturnUrl && /^[a-z]+:\/\/.+/i.test(twaReturnUrl) ? (twaReturnUrl as `${string}://${string}`) : null,
} as const;
