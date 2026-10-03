interface ImportMetaEnv {
  readonly PUBLIC_ALLOW_INDEXING?: string;
  readonly PUBLIC_FORM_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
