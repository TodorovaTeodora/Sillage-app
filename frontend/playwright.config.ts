import { defineConfig, devices } from '@playwright/test'

const backendCommand = process.platform === 'win32'
  ? '.\\mvnw.cmd spring-boot:run'
  : './mvnw spring-boot:run'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  use: {
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: backendCommand,
      cwd: '../backend',
      url: 'http://127.0.0.1:8081/api/fragrances/facets',
      env: {
        SERVER_PORT: '8081',
        FRAGRANCE_PROVIDER: 'demo',
        SPRING_DATASOURCE_URL: 'jdbc:h2:mem:sillage-e2e',
        SPRING_JPA_HIBERNATE_DDL_AUTO: 'create-drop',
      },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4173',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: 'backend-api',
      testMatch: 'api/**/*.spec.ts',
      use: {
        baseURL: 'http://127.0.0.1:8081',
      },
    },
    {
      name: 'chromium',
      testMatch: 'e2e/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://127.0.0.1:4173',
        channel: 'chrome',
      },
    },
  ],
})
