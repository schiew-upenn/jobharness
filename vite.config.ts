/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// GitHub Pages serves this app under /<repo name>/, so every asset path must
// start with it. A wrong `base` gives a blank page with a green build log.
export default defineConfig({
  base: "/jobharness/",
  plugins: [react()],
  test: {
    environment: "happy-dom",
  },
});
