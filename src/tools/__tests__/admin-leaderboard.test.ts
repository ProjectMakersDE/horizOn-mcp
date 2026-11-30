import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerAdminLeaderboardTools } from "../admin/leaderboard.js";

// Contract checked against horizOn-Server AdminLeaderboardController (develop 71916ec5, TASK-1168)
// on 2026-11-30: GET /api/v1/admin/leaderboard takes leaderboardId and, with it, period. Never call a live API here.

const BASE = "https://leaderboard.test.invalid";
const PROJECT_KEY = "11111111-1111-4111-8111-111111111111";
const BOARD_ID = "22222222-2222-4222-8222-222222222222";

type TextResult = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe("admin leaderboard entry tools over MCP", () => {
  let server: McpServer;
  let client: Client;
  let request: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    vi.stubEnv("HORIZON_ACCOUNT_API_KEY", "test-account-key");
    vi.stubEnv("HORIZON_BASE_URL", BASE);
    request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ entries: [] })));
    vi.stubGlobal("fetch", request);
    server = new McpServer({ name: "test", version: "1.0.0" });
    registerAdminLeaderboardTools(server);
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

  function lastUrl(): URL {
    return new URL(request.mock.calls[request.mock.calls.length - 1][0]);
  }

  it("lists without board or period filters by default", async () => {
    await client.callTool({ name: "horizon_admin_leaderboard_list", arguments: { projectApiKeyId: PROJECT_KEY } });
    const url = lastUrl();
    expect(url.pathname).toBe("/api/v1/admin/leaderboard");
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: "0", size: "20", apiKeyId: PROJECT_KEY });
  });

  it("lists the rows of a board's previous period", async () => {
    await client.callTool({
      name: "horizon_admin_leaderboard_list",
      arguments: { leaderboardId: BOARD_ID, period: "previous" },
    });
    expect(Object.fromEntries(lastUrl().searchParams)).toEqual({
      page: "0",
      size: "20",
      leaderboardId: BOARD_ID,
      period: "previous",
    });
  });

  it("rejects period without leaderboardId before calling the server", async () => {
    const result = (await client.callTool({
      name: "horizon_admin_leaderboard_list",
      arguments: { period: "previous" },
    })) as TextResult;
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("leaderboardId");
    expect(request).not.toHaveBeenCalled();
  });
});
