import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  // The existing code already matches Ultracite's defaults (double quotes,
  // semicolons, 2-space indent), so no style options need carrying over.
  ignorePatterns: [
    ...ultracite.ignorePatterns,
    // Local agent and tool state is not project source.
    ".cachebro/**",
    ".oc/**",
  ],
});
