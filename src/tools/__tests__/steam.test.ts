import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../../server.js";

// Contract: docs/features/steam-integration/API-ENDPOINTS.md (workspace). The server side
// is built in parallel, so these tests use a fetch fixture and check the wire shape only.
const userId = "550e8400-e29b-41d4-a716-446655440000";
const session = { userId, sessionToken: "fixture-player-session" };
const ticket = "14000000A1B2C3D4E5F6";
const steamId = "76561198000000001";
let client: Client;
let request: ReturnType<typeof vi.fn>;
const call = (name: string, args: Record<string, unknown>) => client.callTool({ name, arguments: args });
const calls = () => request.mock.calls as unknown as [string, RequestInit][];
const text = (result: Awaited<ReturnType<typeof call>>) => (result.content as { text: string }[])[0].text;
const reply = (status: number, body: unknown) => request.mockImplementationOnce(async () => new Response(JSON.stringify(body), { status }));

beforeEach(async () => {
  vi.stubEnv("HORIZON_API_KEY", "fixture-app-key");
  vi.stubEnv("HORIZON_ACCOUNT_API_KEY", "fixture-account-key");
  vi.stubEnv("HORIZON_BASE_URL", "http://fixture.invalid");
  vi.spyOn(console, "error").mockImplementation(() => {});
  request = vi.fn(async () => new Response(JSON.stringify({ userId }), { status: 200 }));
  vi.stubGlobal("fetch", request);
  client = new Client({ name: "steam-test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([createServer().connect(b), client.connect(a)]);
});
afterEach(async () => { await client?.close(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Steam sign in over actual MCP transport", () => {
  it("sends the STEAM signin body with only the explicit options", async () => {
    reply(200, { userId, authStatus: "AUTHENTICATED", accessToken: "fixture-access", created: true, steamId });
    const result = await call("horizon_signin_steam", { steamTicket: ticket, displayName: "Ana", createIfMissing: true });
    expect(result.isError).toBeFalsy();
    expect(JSON.parse(text(result))).toMatchObject({ created: true, steamId });
    expect(calls()[0][0]).toBe("http://fixture.invalid/api/v1/app/user-management/signin");
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ type: "STEAM", steamTicket: ticket, createIfMissing: true, displayName: "Ana" });
    expect(calls()[0][1].headers).toMatchObject({ "X-API-Key": "fixture-app-key" });
    expect(calls()[0][1].headers).not.toHaveProperty("Authorization");
    await call("horizon_signin_steam", { steamTicket: ticket });
    expect(JSON.parse(calls()[1][1].body as string)).toEqual({ type: "STEAM", steamTicket: ticket });
  });

  it("sends preferredLanguage as Accept-Language header, not in the signin body", async () => {
    reply(200, { userId, authStatus: "AUTHENTICATED", accessToken: "fixture-access" });
    await call("horizon_signin_steam", { steamTicket: ticket, preferredLanguage: "de" });
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ type: "STEAM", steamTicket: ticket });
    expect(calls()[0][1].headers).toMatchObject({ "Accept-Language": "de" });
  });

  it("validates the ticket before HTTP", async () => {
    for (const steamTicket of ["", "not-hex!", "A".repeat(4097)]) {
      expect((await call("horizon_signin_steam", { steamTicket })).isError).toBe(true);
    }
    expect((await call("horizon_signin_steam", { steamTicket: ticket, displayName: "  " })).isError).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    [401, "INVALID_STEAM_TICKET", "fresh ticket"],
    [400, "STEAM_NOT_CONFIGURED", "dashboard"],
    [403, "STEAM_NOT_OWNED", "does not own"],
    [503, "STEAM_UNAVAILABLE", "Nothing was created"],
    [404, "USER_NOT_FOUND", ""],
  ])("passes HTTP %i %s through readably and never echoes the ticket", async (status, authStatus, hint) => {
    reply(status, { authStatus, message: `rejected ${ticket}` });
    const result = await call("horizon_signin_steam", { steamTicket: ticket });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain(`HTTP ${status}`);
    expect(text(result)).toContain(authStatus);
    expect(text(result)).toContain(hint);
    expect(text(result)).not.toContain(ticket);
    expect(request).toHaveBeenCalledOnce();
  });
});

describe("Linking Steam and other providers", () => {
  it("links with the player's own session and body", async () => {
    reply(200, { userId, steamId, isAnonymous: false, authStatus: "AUTHENTICATED" });
    const result = await call("horizon_link_steam", { ...session, steamTicket: ticket, preferredLanguage: "de" });
    expect(JSON.parse(text(result))).toMatchObject({ steamId });
    expect(calls()[0][0]).toBe("http://fixture.invalid/api/v1/app/user-management/link");
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ userId, sessionToken: "fixture-player-session", type: "STEAM", steamTicket: ticket, preferredLanguage: "de" });
  });

  it.each([
    ["horizon_link_steam", { steamTicket: ticket }],
    ["horizon_link_email", { email: "player@example.test", password: "fixture-password" }],
    ["horizon_link_google", { googleAuthorizationCode: "fixture-code", googleRedirectUri: "" }],
    ["horizon_link_apple", { appleIdentityToken: "fixture.jwt.token" }],
  ])("%s names PROVIDER_ALREADY_SET and PROVIDER_ALREADY_LINKED without a guest-only block", async (name, args) => {
    for (const authStatus of ["PROVIDER_ALREADY_SET", "PROVIDER_ALREADY_LINKED"]) {
      reply(409, { authStatus });
      const result = await call(name, { ...session, ...args });
      expect(result.isError).toBe(true);
      expect(text(result)).toContain(`HTTP 409`);
      expect(text(result)).toContain(authStatus);
      expect(text(result).split("\n").length).toBeGreaterThan(1);
    }
    const { tools } = await client.listTools();
    expect(tools.find(tool => tool.name === name)?.description).not.toMatch(/accounts that are not guests/);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("does not forbid a non guest player on the client side", async () => {
    reply(200, { userId, email: "player@example.test", isAnonymous: false, authStatus: "USER_NOT_VERIFIED" });
    const result = await call("horizon_link_email", { ...session, email: "player@example.test", password: "fixture-password" });
    expect(result.isError).toBeFalsy();
    expect(JSON.parse(calls()[0][1].body as string)).toMatchObject({ type: "EMAIL" });
  });
});

describe("Steam friend match", () => {
  it("posts the Steam IDs with the Bearer session and returns the match list unchanged", async () => {
    const answer = { matches: [{ steamId, userId, display: { name: "Ana", profile: { avatarId: "a1", frameId: null, badges: [] } }, state: "FRIEND" }], autoFriends: true, friendsRevision: 12 };
    reply(200, answer);
    const result = await call("horizon_match_steam_friends", { ...session, steamIds: [steamId, "76561198000000002"] });
    expect(JSON.parse(text(result))).toEqual(answer);
    expect(calls()[0][0]).toBe("http://fixture.invalid/api/v1/app/steam/friends/match");
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ userId, steamIds: [steamId, "76561198000000002"] });
    expect(calls()[0][1].headers).toMatchObject({ Authorization: "Bearer fixture-player-session", "X-API-Key": "fixture-app-key" });
  });

  it("rejects an empty list, more than 2000 IDs and malformed IDs before HTTP", async () => {
    for (const steamIds of [[], Array.from({ length: 2001 }, () => steamId), ["123"], [76561198000000001]]) {
      expect((await call("horizon_match_steam_friends", { ...session, steamIds })).isError).toBe(true);
    }
    expect(request).not.toHaveBeenCalled();
  });

  it("shows RATE_LIMITED with retryAfterSeconds and STEAM_NOT_LINKED readably", async () => {
    reply(429, { code: "RATE_LIMITED", message: "Too often", retryAfterSeconds: 540 });
    const limited = await call("horizon_match_steam_friends", { ...session, steamIds: [steamId] });
    expect(limited.isError).toBe(true);
    expect(text(limited)).toContain("RATE_LIMITED");
    expect(text(limited)).toContain("Retry after 540 seconds");
    reply(400, { code: "STEAM_NOT_LINKED", message: "No Steam ID" });
    const unlinked = await call("horizon_match_steam_friends", { ...session, steamIds: [steamId] });
    expect(text(unlinked)).toContain("horizon_link_steam");
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe("Steam descriptions and achievements", () => {
  it("states that MCP cannot create tickets", async () => {
    const { tools } = await client.listTools();
    for (const name of ["horizon_signin_steam", "horizon_link_steam"]) {
      expect(tools.find(tool => tool.name === name)?.description).toMatch(/cannot create/i);
    }
    expect(tools.find(tool => tool.name === "horizon_match_steam_friends")?.description).toMatch(/cannot read the Steam friends list/);
  });

  it("accepts steamApiName on admin definitions and rejects an invalid one before HTTP", async () => {
    const apiKeyId = "650e8400-e29b-41d4-a716-446655440001";
    const definition = { key: "first-win", name: "First win", mode: "manual", steamApiName: "ACH_FIRST_WIN" };
    await call("horizon_admin_achievements_definitions_set", { projectApiKeyId: apiKeyId, expectedRevision: 1, definitions: [definition] });
    expect(JSON.parse(calls()[0][1].body as string).definitions[0]).toMatchObject({ steamApiName: "ACH_FIRST_WIN" });
    const bad = await call("horizon_admin_achievements_definitions_set", { projectApiKeyId: apiKeyId, expectedRevision: 2, definitions: [{ ...definition, steamApiName: "not valid!" }] });
    expect(bad.isError).toBe(true);
    expect(request).toHaveBeenCalledOnce();
  });

  it("passes steamApiName on definitions and newlyUnlockedSteamApiNames through and validates both in statistics output", async () => {
    const unlocked = { achievements: { definitions: [{ key: "first-win", steamApiName: "ACH_FIRST_WIN" }] }, newlyUnlocked: ["first-win"], newlyUnlockedSteamApiNames: ["ACH_FIRST_WIN"], replayed: false, deliveryResults: [] };
    reply(200, unlocked);
    expect(JSON.parse(text(await call("horizon_unlock_achievement", { ...session, key: "first-win" })))).toEqual(unlocked);
    const stats = { userId, definitionVersion: 1, definitions: null, revision: 2, values: [], operationWindow: { serverTimeUnixMillis: 1, maxAgeSeconds: 1, maxFutureSkewSeconds: 1 }, operationId: null, replayed: false };
    for (const extra of [{ newlyUnlocked: ["first-win", "other"], newlyUnlockedSteamApiNames: ["ACH_FIRST_WIN"] }, { newlyUnlocked: [], newlyUnlockedSteamApiNames: [] }, { newlyUnlocked: ["legacy-key"] }]) {
      reply(200, { ...stats, ...extra });
      const result = await call("horizon_get_statistics", session);
      expect(result.isError, JSON.stringify(result)).toBeFalsy();
      expect(result.structuredContent).toMatchObject(extra);
    }
    reply(200, { ...stats, newlyUnlocked: [{ key: "first-win", steamApiName: "ACH_FIRST_WIN" }] });
    expect((await call("horizon_get_statistics", session)).isError).toBe(true);
  });
});
