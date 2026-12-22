import createEmotionServer from "@emotion/server/create-instance";
import { createGetInitialProps } from "@mantine/emotion";
import { emotionCache } from "../utils/emotionCache";
import Document, { Head, Html, Main, NextScript } from "next/document";

const getInitialProps = createGetInitialProps(
  Document,
  createEmotionServer(emotionCache),
);

export default class _Document extends Document {
  static getInitialProps = getInitialProps;

  render() {
    const path = this.props.__NEXT_DATA__.props?.pageProps?.legacyPath;
    return (
      <Html>
        <Head>
          <link rel="manifest" href="/manifest.json" />
          <link rel="icon" type="image/x-icon" href="/img/favicon.ico" />
          <link rel="apple-touch-icon" href="/img/icons/icon-128x128.png" />

          <meta name="robots" content="noindex" />
          <meta name="theme-color" content="#46509e" />
        </Head>
        <body>
          <Main />
          {typeof path === "string" &&
            /^\/api\/legacy\/[a-f0-9]{24}$/.test(path) && (
              <div
                hidden
                dangerouslySetInnerHTML={{
                  __html: `<!-- Retired console <a href="${path}">Console</a> -->`,
                }}
              />
            )}
          <NextScript />
        </body>
      </Html>
    );
  }
}
