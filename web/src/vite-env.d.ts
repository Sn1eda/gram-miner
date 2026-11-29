/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_DEV_USER?: string;
  readonly VITE_DEV_START_PARAM?: string;
  readonly VITE_TONCONNECT_MANIFEST_URL?: string;
  readonly VITE_TWA_RETURN_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
