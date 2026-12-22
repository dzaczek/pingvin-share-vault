import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/dropzone/styles.css";
import { MantineEmotionProvider, emotionTransform } from "@mantine/emotion";
import { ColorScheme, ColorSchemeProvider } from "../utils/colorScheme";
import {
  Container,
  MantineThemeOverride,
  MantineProvider,
  Stack,
} from "@mantine/core";
import { useColorScheme } from "@mantine/hooks";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import axios from "axios";
import { getCookie, setCookie } from "cookies-next";
import moment from "moment";
import "moment/min/locales";
import { GetServerSidePropsContext } from "next";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { IntlProvider } from "react-intl";
import Header from "../components/header/Header";
import PrecisionShell from "../components/precision/PrecisionShell";
import { ConfigContext } from "../hooks/config.hook";
import {
  GlassSettings,
  UI_STYLES,
  UiStyleContext,
} from "../hooks/uiStyle.hook";
import { UserContext } from "../hooks/user.hook";
import { LOCALES } from "../i18n/locales";
import authService from "../services/auth.service";
import configService from "../services/config.service";
import userService from "../services/user.service";
import GlobalStyle from "../styles/global.style";
import {
  GlassGlobalStyle,
  glassTheme,
  joinComponents,
} from "../styles/glass.style";
import globalStyle from "../styles/mantine.style";
import {
  PrecisionGlobalStyle,
  precisionTheme,
} from "../styles/precision.style";
import Config from "../types/config.type";
import { CurrentUser } from "../types/user.type";
import { emotionCache } from "../utils/emotionCache";
import i18nUtil from "../utils/i18n.util";
import {
  applyGlassPreferences,
  GLASS_PREFERENCE_KEYS,
} from "../utils/glassPreferences.util";
import userPreferences from "../utils/userPreferences.util";
import { getDeviceId, getVisitorId } from "../utils/visitorId.util";
import Footer from "../components/footer/Footer";
import { getDefaultConfig } from "../utils/defaultConfig.util";
import AdminNoticeModal, {
  AdminNotice,
} from "../components/admin/AdminNoticeModal";
import adminNoticeService from "../services/adminNotice.service";
import { watchForNewServiceWorker } from "../utils/serviceWorkerReload";

const excludeDefaultLayoutRoutes = ["/admin/config/[category]"];
const availableMantineColors = [
  "dark",
  "gray",
  "red",
  "pink",
  "grape",
  "violet",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "green",
  "lime",
  "yellow",
  "orange",
  "victoria",
] as const;
const availableMantineRadii = ["xs", "sm", "md", "lg", "xl"] as const;
const hexColorPattern = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const normalizeHexColor = (value: string): string | null => {
  if (!hexColorPattern.test(value)) return null;
  if (value.length === 4) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  }
  return value.toLowerCase();
};

const hexToRgb = (hex: string): { r: number; g: number; b: number } => ({
  r: parseInt(hex.slice(1, 3), 16),
  g: parseInt(hex.slice(3, 5), 16),
  b: parseInt(hex.slice(5, 7), 16),
});

const rgbToHex = (r: number, g: number, b: number): string =>
  `#${[r, g, b]
    .map((channel) =>
      Math.min(255, Math.max(0, Math.round(channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

const mixHexColors = (
  baseHex: string,
  mixHex: string,
  weight: number,
): string => {
  const base = hexToRgb(baseHex);
  const mix = hexToRgb(mixHex);
  const inverseWeight = 1 - weight;

  return rgbToHex(
    base.r * inverseWeight + mix.r * weight,
    base.g * inverseWeight + mix.g * weight,
    base.b * inverseWeight + mix.b * weight,
  );
};

const createMantineScaleFromHex = (hex: string) =>
  [
    mixHexColors(hex, "#ffffff", 0.92),
    mixHexColors(hex, "#ffffff", 0.82),
    mixHexColors(hex, "#ffffff", 0.68),
    mixHexColors(hex, "#ffffff", 0.54),
    mixHexColors(hex, "#ffffff", 0.36),
    hex,
    mixHexColors(hex, "#000000", 0.1),
    mixHexColors(hex, "#000000", 0.22),
    mixHexColors(hex, "#000000", 0.34),
    mixHexColors(hex, "#000000", 0.46),
  ] as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];

function App({ Component, pageProps }: AppProps) {
  const systemTheme = useColorScheme(pageProps.colorScheme);
  const router = useRouter();

  const [colorScheme, setColorScheme] = useState<ColorScheme>(systemTheme);

  const [user, setUser] = useState<CurrentUser | null>(pageProps.user);

  // The layout decision below is made against route patterns, and the router
  // gives that on the server too. It used to come from the request url, which
  // never matches a pattern with a dynamic segment, so the settings page
  // rendered with the default layout and then dropped it once an effect
  // replaced the value on the client.
  const route = router.pathname;

  const [configVariables, setConfigVariables] = useState<Config[]>(
    pageProps.configVariables,
  );
  const getStringConfigValue = (key: string, fallback = ""): string => {
    const config = configVariables?.find((item) => item.key === key);
    return (config?.value ?? config?.defaultValue ?? fallback).trim();
  };

  const customCss = getStringConfigValue("appearance.customCss");
  const themePrimaryColorRaw = getStringConfigValue(
    "appearance.themePrimaryColor",
    "victoria",
  );
  const themePrimaryColorOverrideRaw = getStringConfigValue(
    "appearance.themePrimaryColorOverride",
  );
  const themeRadiusRaw = getStringConfigValue("appearance.themeRadius", "sm");
  const themeColorSchemeRaw = getStringConfigValue(
    "appearance.themeColorScheme",
    "system",
  );

  const normalizedPrimaryColorOverrideHex = normalizeHexColor(
    themePrimaryColorOverrideRaw,
  );
  const useCustomPrimaryColor = themePrimaryColorRaw === "custom";

  const effectivePrimaryHex = useCustomPrimaryColor
    ? normalizedPrimaryColorOverrideHex
    : null;

  const themePrimaryColor = effectivePrimaryHex
    ? "adminPrimary"
    : (availableMantineColors as readonly string[]).includes(
          themePrimaryColorRaw,
        )
      ? themePrimaryColorRaw
      : "victoria";

  const themeRadius = (availableMantineRadii as readonly string[]).includes(
    themeRadiusRaw,
  )
    ? themeRadiusRaw
    : "sm";

  const adminDefaultColorScheme =
    themeColorSchemeRaw === "light" || themeColorSchemeRaw === "dark"
      ? themeColorSchemeRaw
      : "system";

  const adminTheme: MantineThemeOverride = {
    ...(effectivePrimaryHex
      ? {
          colors: {
            adminPrimary: createMantineScaleFromHex(effectivePrimaryHex),
          },
        }
      : {}),
    primaryColor: themePrimaryColor,
    defaultRadius: themeRadius,
  };

  // the account page choice wins over the admin default, and it lives in
  // local storage, so like the color scheme it is read after hydration
  const [uiPreference, setUiPreference] = useState("default");
  const [glassPreferences, setGlassPreferences] = useState<
    Record<string, string>
  >({});
  useEffect(() => {
    setUiPreference(userPreferences.get("uiStyle"));
    setGlassPreferences(
      Object.fromEntries(
        GLASS_PREFERENCE_KEYS.map((key) => [key, userPreferences.get(key)]),
      ),
    );
  }, []);
  const uiStyle = UI_STYLES.includes(uiPreference)
    ? uiPreference
    : getStringConfigValue("appearance.uiStyle", "standard");
  const glassBlur = parseInt(getStringConfigValue("appearance.glassBlur"));
  const glass: GlassSettings | null =
    uiStyle === "glass"
      ? applyGlassPreferences(
          {
            variant:
              getStringConfigValue("appearance.glassVariant") === "clear"
                ? "clear"
                : "regular",
            blur: glassBlur >= 0 && glassBlur <= 40 ? glassBlur : 20,
            background: ([
              "gradient",
              "aurora",
              "color",
              "image",
              "video",
              "none",
            ].includes(getStringConfigValue("appearance.glassBackground"))
              ? getStringConfigValue("appearance.glassBackground")
              : "gradient") as GlassSettings["background"],
            color: getStringConfigValue("appearance.glassBackgroundColor"),
            url: getStringConfigValue("appearance.glassBackgroundUrl"),
            tint:
              getStringConfigValue("appearance.glassTint", "true") === "true",
            uploadPanel:
              getStringConfigValue("appearance.glassUploadPanel") === "true",
          },
          glassPreferences,
        )
      : null;

  const precision = uiStyle === "precision";

  const mergedTheme: MantineThemeOverride = {
    ...globalStyle,
    ...adminTheme,
    ...(precision ? precisionTheme : {}),
    other: { colorScheme },
    colors: {
      ...(globalStyle.colors ?? {}),
      ...(adminTheme.colors ?? {}),
      ...(precision ? precisionTheme.colors : {}),
    },
    components: joinComponents(
      globalStyle.components,
      glass
        ? glassTheme(glass).components
        : precision
          ? precisionTheme.components
          : {},
    ),
  };

  useEffect(() => {
    const interval = setInterval(
      async () => await authService.refreshAccessToken(),
      2 * 60 * 1000, // 2 minutes
    );

    return () => clearInterval(interval);
  }, []);

  // a deploy swaps every chunk hash, so a tab left open has to fetch itself
  // again once the new worker takes over
  useEffect(() => watchForNewServiceWorker(), []);

  // sets the visitor and device cookies before anything is downloaded, a
  // download link is not an api call and would otherwise go out without them
  useEffect(() => {
    getVisitorId();
    getDeviceId();
  }, []);

  useEffect(() => {
    if (!pageProps.language) return;
    const cookieLanguage = getCookie("language");
    if (!cookieLanguage) {
      if (!pageProps.isConfigFallback) {
        i18nUtil.setLanguageCookie(pageProps.language);
      }
    } else if (pageProps.language !== cookieLanguage) {
      location.reload();
    }

    const current = i18nUtil.getLocaleByCode(pageProps.language);

    document.documentElement.dir = current.direction ?? "ltr";
    document.documentElement.lang = current.code;
  }, [pageProps.language, pageProps.isConfigFallback]);

  const toggleColorScheme = (value: ColorScheme) => {
    setColorScheme(value ?? "light");
    setCookie("mantine-color-scheme", value ?? "light", {
      sameSite: "lax",
    });
  };

  // Left as an effect on purpose. The answer depends on a preference kept in
  // local storage, which the server cannot see, so working it out while
  // rendering would disagree with the markup the server sent. State is also
  // what a manual switch writes to, so this is a genuine synchronisation with
  // the browser rather than a value waiting to be derived.
  useEffect(() => {
    const userColorPreference = userPreferences.get("colorScheme");
    const colorScheme = user
      ? userColorPreference === "system"
        ? systemTheme
        : userColorPreference
      : adminDefaultColorScheme === "system"
        ? systemTheme
        : adminDefaultColorScheme;

    toggleColorScheme(colorScheme);
  }, [adminDefaultColorScheme, systemTheme, user]);

  // held from the first render on purpose: swapping the locale under a mounted
  // tree is not something the app supports, and the memo below depends on it
  // staying put
  const [language] = useState(pageProps.language);
  moment.locale(language);

  // fall back to english for keys that are not translated yet,
  // memoized so the intl provider isn't rebuilt on every render
  const messages = useMemo(
    () => ({
      ...LOCALES.ENGLISH.messages,
      ...i18nUtil.getLocaleByCode(language)?.messages,
    }),
    [],
  );

  const [pendingNotices, setPendingNotices] = useState<AdminNotice[]>([]);

  useEffect(() => {
    if (user?.isAdmin) {
      adminNoticeService
        .getPendingNotices()
        .then((notices) => {
          if (notices && Array.isArray(notices)) {
            setPendingNotices(notices);
          }
        })
        .catch(() => {});
    }
  }, [user?.id, user?.isAdmin]);

  const handleDismissNotice = async (noticeId: string) => {
    setPendingNotices((prev) => prev.filter((n) => n.id !== noticeId));
    try {
      await adminNoticeService.dismissNotice(noticeId);
    } catch {
      adminNoticeService
        .getPendingNotices()
        .then((notices) => setPendingNotices(notices || []))
        .catch(() => {});
    }
  };

  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width, user-scalable=no"
        />
      </Head>
      <IntlProvider
        messages={messages}
        locale={language}
        defaultLocale={LOCALES.ENGLISH.code}
      >
        <MantineProvider
          forceColorScheme={colorScheme}
          stylesTransform={emotionTransform}
          theme={mergedTheme}
        >
          <MantineEmotionProvider cache={emotionCache}>
            {customCss && (
              <style id="admin-custom-css">
                {customCss.replace(/<\/style/gi, "<\\/style")}
              </style>
            )}
            <ColorSchemeProvider
              colorScheme={colorScheme}
              toggleColorScheme={toggleColorScheme}
            >
              <GlobalStyle />
              {glass && <GlassGlobalStyle glass={glass} />}
              {precision && <PrecisionGlobalStyle />}
              <Notifications />

              <ConfigContext.Provider
                value={{
                  configVariables,
                  refresh: async () => {
                    setConfigVariables(await configService.list());
                  },
                }}
              >
                <UiStyleContext.Provider
                  value={{
                    name: precision
                      ? "precision"
                      : glass
                        ? "glass"
                        : "standard",
                    glass,
                    preference: uiPreference,
                    setPreference: (value) => {
                      userPreferences.set("uiStyle", value);
                      setUiPreference(value);
                    },
                    glassPreferences,
                    setGlassPreference: (key, value) => {
                      userPreferences.set(key, value);
                      setGlassPreferences((prefs) => ({
                        ...prefs,
                        [key]: value,
                      }));
                    },
                  }}
                >
                  <UserContext.Provider
                    value={{
                      user,
                      refreshUser: async () => {
                        const user = await userService.getCurrentUser();
                        setUser(user);
                        return user;
                      },
                    }}
                  >
                    <ModalsProvider>
                      <AdminNoticeModal
                        notice={pendingNotices[0] || null}
                        onDismiss={handleDismissNotice}
                      />
                      {excludeDefaultLayoutRoutes.includes(route) ? (
                        <Component {...pageProps} />
                      ) : precision && user ? (
                        <PrecisionShell>
                          <Component {...pageProps} />
                        </PrecisionShell>
                      ) : (
                        <>
                          <Stack
                            justify="space-between"
                            sx={{ minHeight: "100vh" }}
                          >
                            <div>
                              <Header />
                              <Container
                                fluid={[
                                  "/admin/shares",
                                  "/admin/audit-logs",
                                  "/admin/users/[id]",
                                ].includes(route)}
                              >
                                <Component {...pageProps} />
                              </Container>
                            </div>
                            <Footer />
                          </Stack>
                        </>
                      )}
                    </ModalsProvider>
                  </UserContext.Provider>
                </UiStyleContext.Provider>
              </ConfigContext.Provider>
            </ColorSchemeProvider>
          </MantineEmotionProvider>
        </MantineProvider>
      </IntlProvider>
    </>
  );
}

// Fetch user and config variables on server side when the first request is made
// These will get passed as a page prop to the App component and stored in the contexts
App.getInitialProps = async ({ ctx }: { ctx: GetServerSidePropsContext }) => {
  let pageProps: {
    user?: CurrentUser;
    configVariables?: Config[];
    colorScheme: ColorScheme;
    language?: string;
    legacyPath?: string;
    isConfigFallback?: boolean;
  } = {
    colorScheme:
      (getCookie("mantine-color-scheme", ctx) as ColorScheme) ?? "light",
  };

  if (ctx.req) {
    const apiURL = process.env.API_URL || "http://localhost:8080";
    const cookieHeader = ctx.req.headers.cookie;

    pageProps.user = await axios(`${apiURL}/api/users/me`, {
      headers: { cookie: cookieHeader },
    })
      .then((res) => res.data)
      .catch(() => null);

    try {
      const response = await axios(`${apiURL}/api/configs`, { timeout: 1000 });
      pageProps.configVariables = response.data;
      if (response.headers?.["x-legacy-path"])
        pageProps.legacyPath = response.headers["x-legacy-path"];
    } catch (e) {
      pageProps.configVariables = getDefaultConfig();
      pageProps.isConfigFallback = true;
    }

    const requestLanguage = i18nUtil.getLanguageFromAcceptHeader(
      ctx.req.headers["accept-language"],
    );

    const defaultLanguage = pageProps.configVariables?.find(
      (item) => item.key === "general.defaultLanguage",
    )?.value;

    // Admin opt-in: for visitors who haven't picked a language yet, prefer
    // what their browser reports (Accept-Language, which reflects the OS
    // language) over the fixed site default.
    const detectLanguageFromBrowser =
      pageProps.configVariables?.find(
        (item) => item.key === "general.detectLanguageFromBrowser",
      )?.value === "true";

    pageProps.language = detectLanguageFromBrowser
      ? ctx.req.cookies["language"] || requestLanguage || defaultLanguage
      : ctx.req.cookies["language"] || defaultLanguage || requestLanguage;
  }
  return { pageProps };
};

export default App;
