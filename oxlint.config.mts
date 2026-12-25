import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";

export default defineConfig({
  env: core.env,
  extends: [core, react, next],
  ignorePatterns: [
    ...core.ignorePatterns,
    // Local agent and tool state is not project source.
    ".cachebro/**",
    ".oc/**",
  ],
  rules: {
    // The preset asks for function expressions; this codebase uses
    // declarations for components and helpers, with arrows for callbacks.
    "func-style": ["error", "declaration", { allowArrowFunctions: true }],
  },
  overrides: [
    {
      // confirm() is a deliberate guard before a permanent delete; it is
      // accessible and a custom dialog would add UI for a single use.
      files: ["src/components/bookmark-card.tsx"],
      rules: {
        "no-alert": "off",
      },
    },
  ],
});
