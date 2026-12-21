const read = (): Record<string, unknown> => {
  if (typeof window === "undefined") return {};
  try {
    const data = JSON.parse(window.localStorage.getItem("preferences") ?? "{}");
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // Storage can be disabled or contain a truncated value.
  }
  return {};
};

function get(key: "colorScheme"): "light" | "dark" | "system";
function get(key: string): string;
function get(key: string) {
  const value = read()[key];
  if (key === "colorScheme")
    return value === "dark" || value === "light" ? value : "system";
  if (typeof value === "string") return value;
  if (key === "locale") return "system";
  if (key === "glassWallpaper") return "";
  return "default";
}

const set = (key: string, value: string) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      "preferences",
      JSON.stringify({ ...read(), [key]: value }),
    );
  } catch {
    // The active theme still lives in React state when persistence is blocked.
  }
};

export default { get, set };
