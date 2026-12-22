import type { OAuthProvider } from "./oauthProvider.interface";
import { GitHubProvider } from "./github.provider";
import { DiscordProvider } from "./discord.provider";

const config = {
  get: (key: string) => {
    if (key === "general.appUrl") return "https://vault.example";
    if (key.endsWith("-clientId")) return "client";
    if (key.endsWith("-clientSecret")) return "fixture-secret";
    return "";
  },
} as never;
const query = { code: "fixture-code", state: "state" };
const token = {
  access_token: "fixture",
  token_type: "Bearer",
  scope: "user:email",
};
const json = (body: unknown) => Response.json(body);
afterEach(() => {
  jest.restoreAllMocks();
});

describe.each([
  ["github", new GitHubProvider(config)],
  ["discord", new DiscordProvider(config)],
] as const)("%s login", (name, provider: OAuthProvider<unknown>) => {
  it.each(["vault", "alternate"])(
    "keeps the %s callback for both requests",
    async (host) => {
      const uri = `https://${host}.example/api/oauth/callback/${name}`;
      const override = host === "alternate" ? uri : undefined;
      const fetchMock = jest
        .spyOn(global, "fetch")
        .mockResolvedValue(json(token));
      const url = new URL(
        await provider.getAuthEndpoint(query.state, override),
      );
      expect(url.searchParams.get("redirect_uri")).toBe(uri);
      expect(url.searchParams.get("state")).toBe(query.state);
      await provider.getToken(query, override);
      const [endpoint, init] = fetchMock.mock.calls[0];
      expect(new URL(String(endpoint)).search).toBe("");
      const body = new URLSearchParams(String(init?.body));
      expect(body.get("redirect_uri")).toBe(uri);
      expect(body.get("code")).toBe(query.code);
    },
  );

  it("stops when the provider declines the code exchange", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValue(json({ error: "invalid_grant" }));
    await expect(provider.getToken(query)).rejects.toMatchObject({
      key: "invalid_token",
    });
  });
});

it("selects the verified primary GitHub address even when hidden on the public profile", async () => {
  const provider = new GitHubProvider(config);
  const requests = jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(json(token))
    .mockResolvedValueOnce(json({ id: 42, login: "alice", name: null }))
    .mockResolvedValueOnce(
      json([
        { email: "other@example.org", primary: false, verified: true },
        {
          email: "alice@example.org",
          primary: true,
          verified: true,
          visibility: null,
        },
      ]),
    );
  const user = await provider.getUserInfo(await provider.getToken(query));
  expect(requests.mock.calls[2][0]).toBe("https://api.github.com/user/emails");
  expect(user).toMatchObject({
    provider: "github",
    providerId: "42",
    providerUsername: "alice",
    email: "alice@example.org",
    emailVerified: true,
  });
});

it("requires a verified primary GitHub address", async () => {
  const provider = new GitHubProvider(config);
  jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(json(token))
    .mockResolvedValueOnce(json({ id: 42, login: "alice" }))
    .mockResolvedValueOnce(
      json([{ email: "alice@example.org", primary: true, verified: false }]),
    );
  await expect(
    provider.getUserInfo(await provider.getToken(query)),
  ).rejects.toMatchObject({ key: "no_email" });
});

it("maps a verified Discord profile", async () => {
  const provider = new DiscordProvider(config);
  jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(json({ ...token, scope: "identify email" }))
    .mockResolvedValueOnce(
      json({
        id: "42",
        username: "alice",
        verified: true,
        email: "alice@example.org",
      }),
    );
  expect(
    await provider.getUserInfo(await provider.getToken(query)),
  ).toMatchObject({
    provider: "discord",
    providerId: "42",
    providerUsername: "alice",
    emailVerified: true,
  });
});
