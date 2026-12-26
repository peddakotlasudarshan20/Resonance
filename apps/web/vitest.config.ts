import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: { include: ["src/**/*.test.ts"], env: { NEXT_PUBLIC_FIREBASE_API_KEY: "test" } },
});
