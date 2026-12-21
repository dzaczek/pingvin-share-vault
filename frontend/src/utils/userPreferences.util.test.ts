import preferences from "./userPreferences.util";

afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
});

it.each(["{", "null", "[]", "false"])("recovers from %s", (raw) => {
  localStorage.setItem("preferences", raw);
  expect(preferences.get("colorScheme")).toBe("system");
  expect(preferences.get("uiStyle")).toBe("default");
  preferences.set("uiStyle", "precision");
  expect(preferences.get("uiStyle")).toBe("precision");
});

it("retains other choices when a setting is invalid", () => {
  localStorage.setItem(
    "preferences",
    JSON.stringify({
      colorScheme: "invalid",
      uiStyle: "glass",
      glassWallpaper: {},
    }),
  );
  expect(preferences.get("colorScheme")).toBe("system");
  expect(preferences.get("glassWallpaper")).toBe("");
  preferences.set("colorScheme", "dark");
  expect(preferences.get("uiStyle")).toBe("glass");
  expect(preferences.get("colorScheme")).toBe("dark");
});

it("allows startup and theme changes with storage disabled", () => {
  jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("blocked");
  });
  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("blocked");
  });
  expect(preferences.get("colorScheme")).toBe("system");
  expect(() => preferences.set("colorScheme", "dark")).not.toThrow();
});
