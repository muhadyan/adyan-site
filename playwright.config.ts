import { defineConfig, devices } from "@playwright/test";

const PORT = 4329;
const ADS_PORT = 4330;

/** The same site built with a fake Google Ads id and label. */
export const ADS_URL = `http://localhost:${ADS_PORT}`;

const server = (build: string, preview: string, port: number, env: Record<string, string>) => ({
  command: `${build} && bunx astro preview --ignore-lock ${preview} --port ${port}`,
  url: `http://localhost:${port}`,
  reuseExistingServer: !process.env.CI,
  timeout: 120_000,
  env,
});

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Tests never reach a real site (Google, wa.me, the live Umami): only localhost resolves.
    launchOptions: { args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] },
  },
  // Started one after the other, so the two builds never share a cache at the same time.
  webServer: [
    server("bun run build", "", PORT, { PUBLIC_GOOGLE_ADS_ID: "", PUBLIC_GOOGLE_ADS_WA_LABEL: "" }),
    server("bunx astro build --outDir dist-ads", "--outDir dist-ads", ADS_PORT, {
      PUBLIC_GOOGLE_ADS_ID: "AW-0000000000",
      PUBLIC_GOOGLE_ADS_WA_LABEL: "Test_Label-1",
    }),
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
