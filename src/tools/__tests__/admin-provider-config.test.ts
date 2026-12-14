import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerAdminSteamConfigTools } from "../admin/steam-config.js";
import { registerAdminAppleConfigTools } from "../admin/apple-config.js";

// Contract checked against horizOn-Server develop a77483de on 2026-12-13:
// AdminApiKeySteamConfigController, SteamConfigDtos, SteamExceptionHandler and
// AdminApiKeyAppleConfigController, AppleConfigDtos. Never call a live API here.

const BASE = "https://provider-config.test.invalid";
const PROJECT_KEY = "11111111-1111-4111-8111-111111111111";
const PUBLISHER_KEY = "0123456789abcdef0123456789ABCDEF";

type TextResult = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe("admin Steam and Apple config tools over MCP", () => {
  let server: McpServer;
  let client: Client;
  let request: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    vi.stubEnv("HORIZON_ACCOUNT_API_KEY", "test-account-key");
    vi.stubEnv("HORIZON_BASE_URL", BASE);
    request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", request);
    server = new McpServer({ name: "test", version: "1.0.0" });
    registerAdminSteamConfigTools(server);
    registerAdminAppleConfigTools(server);
    client = new Client({ name: "test", version: "1.0.0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(a), client.connect(b)]);
  });

  afterEach(async () => {
    await client.close();
    await server.close();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function lastCall(): { url: URL; options: RequestInit & { headers: Record<string, string> } } {
    const [url, options] = request.mock.calls[request.mock.calls.length - 1];
    return { url: new URL(url), options };
  }

  const steamConfig = {
    enabled: true,
    appId: 480,
    publisherKeySet: true,
    publisherKeyHint: "CDEF",
    requireOwnership: false,
    autoFriends: true,
    updatedAt: "2026-12-13T10:00:00",
  };

  it("registers the eight tools with matching annotations", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "horizon_admin_apple_config_delete",
      "horizon_admin_apple_config_get",
      "horizon_admin_apple_config_set",
      "horizon_admin_apple_config_test",
      "horizon_admin_steam_config_delete",
      "horizon_admin_steam_config_get",
      "horizon_admin_steam_config_set",
      "horizon_admin_steam_config_test",
    ]);
    const byName = new Map(tools.map((t) => [t.name, t]));
    for (const provider of ["steam", "apple"]) {
      for (const action of ["get", "test"]) {
        expect(byName.get(`horizon_admin_${provider}_config_${action}`)?.annotations?.readOnlyHint).toBe(true);
      }
      for (const action of ["set", "delete"]) {
        expect(byName.get(`horizon_admin_${provider}_config_${action}`)?.annotations?.destructiveHint).toBe(true);
      }
    }
    expect(byName.get("horizon_admin_steam_config_set")?.description).toContain("STEAM_CONFIG_INVALID");
    expect(byName.get("horizon_admin_steam_config_set")?.description).toContain("STEAM_SECRET_STORAGE_UNAVAILABLE");
  });

  it("reads the Steam config of a project key with the account key header", async () => {
    request.mockResolvedValueOnce(new Response(JSON.stringify(steamConfig)));
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_get",
      arguments: { projectApiKeyId: PROJECT_KEY },
    })) as TextResult;
    expect(result.isError).not.toBe(true);
    const { url, options } = lastCall();
    expect(url.origin + url.pathname).toBe(`${BASE}/api/v1/admin/api-keys/${PROJECT_KEY}/steam-config`);
    expect(options.method).toBe("GET");
    expect(options.headers["X-Account-API-Key"]).toBe("test-account-key");
    expect(JSON.parse(result.content[0].text)).toEqual(steamConfig);
  });

  it("sends only the passed Steam fields and never returns the publisher key", async () => {
    // A response that carried the key would still not reach the caller.
    request.mockResolvedValueOnce(new Response(JSON.stringify({ ...steamConfig, publisherKey: PUBLISHER_KEY })));
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_set",
      arguments: { projectApiKeyId: PROJECT_KEY, enabled: true, appId: 480, publisherKey: PUBLISHER_KEY },
    })) as TextResult;
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/steam-config`);
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body as string)).toEqual({ enabled: true, appId: 480, publisherKey: PUBLISHER_KEY });
    expect(result.isError).not.toBe(true);
    expect(result.content[0].text).not.toContain(PUBLISHER_KEY);
    expect(JSON.parse(result.content[0].text)).toEqual(steamConfig);
  });

  it("changes a single Steam switch without touching the stored key", async () => {
    await client.callTool({
      name: "horizon_admin_steam_config_set",
      arguments: { projectApiKeyId: PROJECT_KEY, autoFriends: false },
    });
    expect(JSON.parse(lastCall().options.body as string)).toEqual({ autoFriends: false });
  });

  it("rejects a malformed publisher key before any request, without echoing it", async () => {
    const malformed = "not-a-steam-key-but-a-secret-zzzz";
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_set",
      arguments: { projectApiKeyId: PROJECT_KEY, publisherKey: malformed },
    })) as TextResult;
    expect(result.isError).toBe(true);
    expect(request).not.toHaveBeenCalled();
    expect(result.content[0].text).not.toContain(malformed);
  });

  it("names STEAM_CONFIG_INVALID from the server", async () => {
    request.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: "STEAM_CONFIG_INVALID", message: "Steam App ID and publisher Web API key are required when Steam is enabled" }),
        { status: 400 },
      ),
    );
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_set",
      arguments: { projectApiKeyId: PROJECT_KEY, enabled: true },
    })) as TextResult;
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("HTTP 400");
    expect(result.content[0].text).toContain("STEAM_CONFIG_INVALID");
  });

  it("tests the stored Steam config with a bodiless POST", async () => {
    request.mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, result: "APP_NOT_IN_KEY" })));
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_test",
      arguments: { projectApiKeyId: PROJECT_KEY },
    })) as TextResult;
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/steam-config/test`);
    expect(options.method).toBe("POST");
    expect(options.body).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toEqual({ ok: false, result: "APP_NOT_IN_KEY" });
  });

  it("removes the Steam config by disabling it and clearing the key", async () => {
    const cleared = { ...steamConfig, enabled: false, publisherKeySet: false, publisherKeyHint: null };
    request.mockResolvedValueOnce(new Response(JSON.stringify(cleared)));
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_delete",
      arguments: { projectApiKeyId: PROJECT_KEY },
    })) as TextResult;
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/steam-config`);
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body as string)).toEqual({ enabled: false, publisherKey: "" });
    expect(JSON.parse(result.content[0].text)).toEqual(cleared);
  });

  it("reads and replaces the Apple config", async () => {
    await client.callTool({ name: "horizon_admin_apple_config_get", arguments: { projectApiKeyId: PROJECT_KEY } });
    let { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/apple-config`);
    expect(options.method).toBe("GET");

    await client.callTool({
      name: "horizon_admin_apple_config_set",
      arguments: { projectApiKeyId: PROJECT_KEY, appleSignInEnabled: true, appleTeamId: "ABCDE12345", appleBundleId: "com.studio.game" },
    });
    ({ url, options } = lastCall());
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/apple-config`);
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body as string)).toEqual({
      appleSignInEnabled: true,
      appleTeamId: "ABCDE12345",
      appleBundleId: "com.studio.game",
    });
  });

  it("tests the Apple config with an optional sample token", async () => {
    await client.callTool({ name: "horizon_admin_apple_config_test", arguments: { projectApiKeyId: PROJECT_KEY } });
    let { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/apple-config/test`);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body as string)).toEqual({});

    await client.callTool({
      name: "horizon_admin_apple_config_test",
      arguments: { projectApiKeyId: PROJECT_KEY, sampleIdentityToken: "a.b.c" },
    });
    ({ options } = lastCall());
    expect(JSON.parse(options.body as string)).toEqual({ sampleIdentityToken: "a.b.c" });
  });

  it("clears the Apple config with DELETE and reports it", async () => {
    request.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const result = (await client.callTool({
      name: "horizon_admin_apple_config_delete",
      arguments: { projectApiKeyId: PROJECT_KEY },
    })) as TextResult;
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/api-keys/${PROJECT_KEY}/apple-config`);
    expect(options.method).toBe("DELETE");
    expect(JSON.parse(result.content[0].text)).toEqual({ projectApiKeyId: PROJECT_KEY, deleted: true });
  });

  it("rejects an id that is not a UUID before any request", async () => {
    const result = (await client.callTool({
      name: "horizon_admin_steam_config_get",
      arguments: { projectApiKeyId: "../../account" },
    })) as TextResult;
    expect(result.isError).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });
});
