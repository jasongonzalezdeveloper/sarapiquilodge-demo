import { defineConfig } from "@playwright/test";

const PORT = 3217;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-CR",
    // Permite usar un Chromium ya instalado: PW_EXECUTABLE=ruta/al/chrome.exe
    launchOptions: { executablePath: process.env.PW_EXECUTABLE },
  },
  projects: [
    { name: "movil", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "pc", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: "npm run build && npm run start",
    url: `http://localhost:${PORT}${BASE}/`,
    env: { PORT: String(PORT) },
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
