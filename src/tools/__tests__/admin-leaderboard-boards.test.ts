import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerAdminLeaderboardBoardTools } from "../admin/leaderboard-boards.js";

// Contract checked against horizOn-Server AdminLeaderboardBoardController and
// CreateLeaderboardRequest / UpdateLeaderboardRequest (develop 59566e75) on 2026-11-29. Never call a live API here.

const BASE = "https://boards.test.invalid";
const PROJECT_KEY = "11111111-1111-4111-8111-111111111111";
const BOARD_ID = "22222222-2222-4222-8222-222222222222";

type TextResult = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe("admin leaderboard board tools over MCP", () => {
  let server: McpServer;
  let client: Client;
  let request: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    vi.stubEnv("HORIZON_ACCOUNT_API_KEY", "test-account-key");
    vi.stubEnv("HORIZON_BASE_URL", BASE);
    request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", request);
    server = new McpServer({ name: "test", version: "1.0.0" });
    registerAdminLeaderboardBoardTools(server);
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

  it("registers the seven board tools with matching annotations", async () => {
    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map((t) => [t.name, t.annotations]));
    expect(Object.keys(byName).sort()).toEqual([
      "horizon_admin_leaderboard_boards_create",
      "horizon_admin_leaderboard_boards_delete",
      "horizon_admin_leaderboard_boards_get",
      "horizon_admin_leaderboard_boards_list",
      "horizon_admin_leaderboard_boards_preview",
      "horizon_admin_leaderboard_boards_rewards_list",
      "horizon_admin_leaderboard_boards_update",
    ]);
    expect(byName.horizon_admin_leaderboard_boards_rewards_list?.readOnlyHint).toBe(true);
    expect(byName.horizon_admin_leaderboard_boards_list?.readOnlyHint).toBe(true);
    expect(byName.horizon_admin_leaderboard_boards_delete?.destructiveHint).toBe(true);
  });

  it("forwards the continuous SUM ceiling without adding a schedule", async () => {
    const options = { scoreMode: "SUM", contributions: { maxTotal: 100 } };
    await client.callTool({ name: "horizon_admin_leaderboard_boards_update", arguments: { boardId: BOARD_ID, ...options } });
    expect(JSON.parse(String(lastCall().options.body))).toEqual(options);
  });

  it("previews a formula and forwards SUM options to the existing board", async () => {
    const inputs = { startValue: 100, total: 40, participants: 2, highest: 30, durationSeconds: 60, elapsedSeconds: 60, goalAt: null };
    await client.callTool({ name: "horizon_admin_leaderboard_boards_preview", arguments: { projectApiKeyId: PROJECT_KEY, formula: "total", inputs } });
    expect(lastCall().url.pathname).toBe("/api/v1/admin/leaderboards/preview");
    expect(JSON.parse(String(lastCall().options.body))).toEqual({ apiKeyId: PROJECT_KEY, formula: "total", inputs });
    request.mockResolvedValue(new Response("{}"));
    const options = { scoreMode: "SUM", contributions: {
      limit: { max: 5, window: "UTC_DAY" },
      effect: { collection: "goals", objectId: BOARD_ID, field: "remaining", format: "integer",
        operation: "SUBTRACT", source: "SCORE", min: 0, max: 1000000, boundary: "CLAMP" },
      nextValue: "startValue", bonus: [{ key: "coins", amount: 25 }],
    } };
    await client.callTool({ name: "horizon_admin_leaderboard_boards_update", arguments: { boardId: BOARD_ID, ...options } });
    expect(JSON.parse(String(lastCall().options.body))).toEqual(options);
  });

  it("lists the boards with apiKeyId as query parameter", async () => {
    await client.callTool({ name: "horizon_admin_leaderboard_boards_list", arguments: { projectApiKeyId: PROJECT_KEY } });
    const { url, options } = lastCall();
    expect(url.pathname).toBe("/api/v1/admin/leaderboards");
    expect(Object.fromEntries(url.searchParams)).toEqual({ apiKeyId: PROJECT_KEY });
    expect(options.method ?? "GET").toBe("GET");
    expect(options.headers["X-Account-API-Key"]).toBe("test-account-key");
  });

  it("creates a board with apiKeyId in the body and DESC as default sort order", async () => {
    await client.callTool({
      name: "horizon_admin_leaderboard_boards_create",
      arguments: { projectApiKeyId: PROJECT_KEY, key: "raid", name: "Raid", validatedOnly: true },
    });
    const { url, options } = lastCall();
    expect(url.pathname).toBe("/api/v1/admin/leaderboards");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body as string)).toEqual({
      apiKeyId: PROJECT_KEY,
      key: "raid",
      name: "Raid",
      sortOrder: "DESC",
      validatedOnly: true,
    });
  });

  it("rejects a board key with uppercase letters before calling the server", async () => {
    const result = (await client.callTool({
      name: "horizon_admin_leaderboard_boards_create",
      arguments: { projectApiKeyId: PROJECT_KEY, key: "Raid", name: "Raid" },
    })) as TextResult;
    expect(result.isError).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it("updates only the given fields and passes the project as query parameter", async () => {
    await client.callTool({
      name: "horizon_admin_leaderboard_boards_update",
      arguments: { boardId: BOARD_ID, projectApiKeyId: PROJECT_KEY, isActive: false },
    });
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/leaderboards/${BOARD_ID}`);
    expect(Object.fromEntries(url.searchParams)).toEqual({ apiKeyId: PROJECT_KEY });
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body as string)).toEqual({ isActive: false });
  });

  it("gets a board without a project for full-account keys", async () => {
    await client.callTool({ name: "horizon_admin_leaderboard_boards_get", arguments: { boardId: BOARD_ID } });
    const { url } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/leaderboards/${BOARD_ID}`);
    expect(url.search).toBe("");
  });

  it("deletes a board and reports it", async () => {
    request.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const result = (await client.callTool({
      name: "horizon_admin_leaderboard_boards_delete",
      arguments: { boardId: BOARD_ID, projectApiKeyId: PROJECT_KEY },
    })) as TextResult;
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/leaderboards/${BOARD_ID}`);
    expect(options.method).toBe("DELETE");
    expect(JSON.parse(result.content[0].text)).toEqual({ boardId: BOARD_ID, deleted: true });
  });
  it("creates a board with a weekly period and reward tiers in the body", async () => {
    const period = { type: "WEEKLY", weekday: 1, hour: 0 };
    const rewardTiers = [
      { from: 1, to: 1, values: [{ key: "coins", amount: 1000 }] },
      { from: 2, to: 10, values: [{ key: "coins", amount: 250 }, { key: "gems", amount: 5 }] },
    ];
    await client.callTool({
      name: "horizon_admin_leaderboard_boards_create",
      arguments: { projectApiKeyId: PROJECT_KEY, key: "weekly", name: "Weekly", period, rewardTiers },
    });
    const { options } = lastCall();
    expect(JSON.parse(options.body as string)).toEqual({
      apiKeyId: PROJECT_KEY,
      key: "weekly",
      name: "Weekly",
      sortOrder: "DESC",
      period,
      rewardTiers,
    });
  });

  it("updates a board to continuous and clears its rewards", async () => {
    await client.callTool({
      name: "horizon_admin_leaderboard_boards_update",
      arguments: { boardId: BOARD_ID, period: { type: "CONTINUOUS" }, rewardTiers: [] },
    });
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/leaderboards/${BOARD_ID}`);
    expect(JSON.parse(options.body as string)).toEqual({ period: { type: "CONTINUOUS" }, rewardTiers: [] });
  });

  it("rejects an out of range period or reward tier before calling the server", async () => {
    for (const args of [
      { boardId: BOARD_ID, period: { type: "WEEKLY", weekday: 8 } },
      { boardId: BOARD_ID, period: { type: "MONTHLY", monthDay: 29 } },
      { boardId: BOARD_ID, period: { type: "DAILY" } },
      { boardId: BOARD_ID, contributions: { nextValue: "100" } },
      { boardId: BOARD_ID, contributions: { maxTotal: 0 } },
      { boardId: BOARD_ID, contributions: { maxTotal: 2.5 } },
      { boardId: BOARD_ID, contributions: { maxTotal: 9007199254740992 } },
      { boardId: BOARD_ID, contributions: { maxTotal: 100, limit: { max: 1, window: "PERIOD" } } },
      { boardId: BOARD_ID, contributions: { script: "x" } },
      { boardId: BOARD_ID, contributions: { limit: { max: 2147483648, window: "PERIOD" } } },
      { boardId: BOARD_ID, contributions: { effect: { collection: "goals", objectId: BOARD_ID, field: "hp", format: "integer",
        min: 0, max: 10, operation: "SUBTRACT", source: "SCORE", amount: 1, boundary: "CLAMP" } } },
      { boardId: BOARD_ID, rewardTiers: [{ from: 1, to: 1, values: [{ key: "coins", amount: 0 }] }] },
      { boardId: BOARD_ID, rewardTiers: [{ from: 1, to: 1, values: [] }] },
    ]) {
      const result = (await client.callTool({ name: "horizon_admin_leaderboard_boards_update", arguments: args })) as TextResult;
      expect(result.isError, JSON.stringify(args)).toBe(true);
    }
    expect(request).not.toHaveBeenCalled();
  });

  it("lists the reward claims of the previous period", async () => {
    await client.callTool({
      name: "horizon_admin_leaderboard_boards_rewards_list",
      arguments: { boardId: BOARD_ID, projectApiKeyId: PROJECT_KEY },
    });
    const { url, options } = lastCall();
    expect(url.pathname).toBe(`/api/v1/admin/leaderboards/${BOARD_ID}/rewards`);
    expect(Object.fromEntries(url.searchParams)).toEqual({ apiKeyId: PROJECT_KEY });
    expect(options.method ?? "GET").toBe("GET");

    await client.callTool({ name: "horizon_admin_leaderboard_boards_rewards_list", arguments: { boardId: BOARD_ID } });
    expect(lastCall().url.search).toBe("");
  });
});
