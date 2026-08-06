import nextConfig from "eslint-config-next";

const configs = Array.isArray(nextConfig) ? nextConfig : [nextConfig];

const eslintConfig = [
  // Generated, self-contained export stylesheets (see scripts/build-export-styles.mjs).
  {
    ignores: ["lib/export-katex-css.ts", "lib/export-highlight-css.ts"],
  },
  ...configs,
];

export default eslintConfig;
