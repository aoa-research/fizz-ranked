/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STUDIO_ADAPTER_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}