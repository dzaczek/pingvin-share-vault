import { createContext, useContext, ReactNode } from "react";
export type ColorScheme = "dark" | "light";
type Settings = {
  colorScheme: ColorScheme;
  toggleColorScheme: (value: ColorScheme) => void;
};
const Context = createContext<Settings>({
  colorScheme: "light",
  toggleColorScheme: () => {},
});
export function ColorSchemeProvider({
  children,
  ...settings
}: Settings & { children: ReactNode }) {
  return <Context.Provider value={settings}>{children}</Context.Provider>;
}
export const useMantineColorScheme = () => useContext(Context);
