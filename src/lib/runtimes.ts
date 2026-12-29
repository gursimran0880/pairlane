/** The files behind each language. `npm run runtimes` copies them into public/runtime. */
export const RUNTIMES = {
  python: {
    folder: "pyodide-314.0.8",
    files: { loader: "pyodide.mjs", engine: "pyodide.asm.mjs", lock: "pyodide-lock.json", wasm: "pyodide.asm.wasm", stdlib: "python_stdlib.zip" },
    source: "pyodide",
  },
  sql: {
    folder: "sql.js-1.17.0",
    files: { engine: "sql-wasm-browser.js", wasm: "sql-wasm-browser.wasm" },
    source: "sql.js/dist",
  },
} as const;
export type EngineLanguage = keyof typeof RUNTIMES;
