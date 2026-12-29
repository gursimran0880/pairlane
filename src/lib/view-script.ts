export const SIZES = { min: 12, max: 22 };

/**
 * Runs in <head> before the first paint, so a saved theme never flashes the
 * wrong colours, and again whenever view.ts saves a choice. "System" follows the device.
 */
export const VIEW_SCRIPT = `(() => {
  const root = document.documentElement, device = matchMedia("(prefers-color-scheme: light)");
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const apply = () => {
    const theme = read("theme"), size = Number(read("code-size"));
    root.classList.toggle("light", theme === "light" || (theme !== "dark" && device.matches));
    if (size >= ${SIZES.min} && size <= ${SIZES.max}) root.style.setProperty("--code-size", size + "px");
    else root.style.removeProperty("--code-size");
  };
  apply();
  device.addEventListener("change", apply);
  addEventListener("storage", apply);
  addEventListener("view", apply);
})()`;
