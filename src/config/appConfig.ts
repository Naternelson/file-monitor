export type AppConfig = {
  pollIntervalMs: number;
  stableCheckDelayMs: number;
  stableChecks: number;
  scanArchive: boolean;
  archiveMaxDaysBack: number;
  roots: Array<{ name: string; path: string }>;
  stagingDir: string;
  dbPath: string;
};

export const CONFIG: AppConfig = {
  pollIntervalMs: 15_000,
  stableCheckDelayMs: 5_000,
  stableChecks: 2,
  scanArchive: true,
  archiveMaxDaysBack: 2,
  roots: [
    {
      name: "AFS_CREATED",
      path: String.raw`.\demo\AFS_CREATED`,
    },
    {
      name: "SYM_CREATED",
      path: String.raw`.\demo\SYM_CREATED`,
    },
  ],
  stagingDir: String.raw`.\staging`,
  dbPath: String.raw`.\data\ingest.sqlite`,
};
