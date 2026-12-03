/** True inside the Tauri webview, false in a plain browser preview. */
export const isDesktop = () =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
