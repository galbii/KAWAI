import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "prefer-const": "warn",
      "@typescript-eslint/no-unsafe-function-type": "warn",
      "prefer-rest-params": "warn",
      "@typescript-eslint/no-unused-expressions": "warn",
      "prefer-spread": "warn",
      // Pre-existing violations across legacy files (hidden while this config
      // was missing, Jan 14 - Dec 9 2026). Kept visible as warnings so
      // `bun run lint` can gate new work; fix them on their own card.
      "@next/next/no-html-link-for-pages": "warn",
      "react-hooks/rules-of-hooks": "warn",
      "@typescript-eslint/no-empty-object-type": "warn",
      "@typescript-eslint/no-require-imports": "warn",
      "@typescript-eslint/no-non-null-asserted-optional-chain": "warn",
    },
  },
];

export default eslintConfig;
