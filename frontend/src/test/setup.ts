import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Nettoie l'écran virtuel après chaque test
afterEach(() => {
  cleanup();
});