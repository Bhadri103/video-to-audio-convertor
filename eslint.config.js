import js from "@eslint/js";
import ts from "typescript-eslint";

export default ts.config(js.configs.recommended, ...ts.configs.recommended, {
  files: ["tests/**/*.mjs"],
  languageOptions: {
    globals: Object.fromEntries(
      [
        "URL",
        "AbortController",
        "Response",
        "document",
        "innerWidth",
        "navigator",
        "setTimeout",
        "MediaRecorder",
        "Blob",
        "Buffer",
      ].map((name) => [name, "readonly"]),
    ),
  },
});
