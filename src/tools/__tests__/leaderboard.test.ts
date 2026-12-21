import { describe, it, expect, vi, afterEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerLeaderboardTools } from "../leaderboard.js";

vi.mock("../api-client.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api-client.js")>();
  return {
    ...actual,
    createApiClientFromEnv: vi.fn(),
  };
});

import { createApiClientFromEnv } from "../api-client.js";

const mockedCreateApiClient = vi.mocked(createApiClientFromEnv);
const registeredTools = new Map<string, { schema: unknown; handler: Function }>();

function createMockServer(): McpServer {
  return {
    registerTool: vi.fn((name: string, config: unknown, handler: Function) => {
      registeredTools.set(name, { schema: config, handler });
    }),
  } as unknown as McpServer;
}

describe("registerLeaderboardTools", () => {
  afterEach(() => {
    registeredTools.clear();
    vi.restoreAllMocks();
  });

  it("registers default and multi-board leaderboard tools", () => {
    const server = createMockServer();
    registerLeaderboardTools(server);

    expect(registeredTools.has("horizon_list_leaderboards")).toBe(true);
    expect(registeredTools.has("horizon_submit_score")).toBe(true);
    expect(registeredTools.has("horizon_get_leaderboard_top")).toBe(true);
    expect(registeredTools.has("horizon_get_user_rank")).toBe(true);
    expect(registeredTools.has("horizon_get_leaderboard_around")).toBe(true);
    expect(registeredTools.has("horizon_get_leaderboard_reward")).toBe(true);
    expect(registeredTools.has("horizon_claim_leaderboard_reward")).toBe(true);
    expect(registeredTools.size).toBe(7);
  });

  it("lists available leaderboard boards", async () => {
    const server = createMockServer();
    registerLeaderboardTools(server);

    const mockGet = vi.fn().mockResolvedValue({ boards: [], totalElements: 0 });
    mockedCreateApiClient.mockReturnValue({ get: mockGet } as any);

    const { handler } = registeredTools.get("horizon_list_leaderboards")!;
    await handler({});

    expect(mockGet).toHaveBeenCalledWith("/api/v1/app/leaderboards");
  });

  it("submits scores to a named board", async () => {
    const server = createMockServer();
    registerLeaderboardTools(server);

    // The API answers with an empty body, which the client turns into null
    const mockPost = vi.fn().mockResolvedValue(null);
    mockedCreateApiClient.mockReturnValue({ post: mockPost } as any);

    const { handler } = registeredTools.get("horizon_submit_score")!;
    const result = await handler({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      score: 1200,
      leaderboardKey: "weekly_speed",
      sessionToken: "session-123",
    });

    expect(mockPost).toHaveBeenCalledWith(
      "/api/v1/app/leaderboards/weekly_speed/submit",
      {
        userId: "550e8400-e29b-41d4-a716-446655440000",
        score: 1200,
        leaderboardKey: "weekly_speed",
      },
      { Authorization: "Bearer session-123" },
    );
    expect(JSON.parse(result.content[0].text)).toEqual({ success: true });
  });

  it("gets top scores from a named board", async () => {
    const server = createMockServer();
    registerLeaderboardTools(server);

    const mockGet = vi.fn().mockResolvedValue({ entries: [] });
    mockedCreateApiClient.mockReturnValue({ get: mockGet } as any);

    const { handler } = registeredTools.get("horizon_get_leaderboard_top")!;
    await handler({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      limit: 5,
      leaderboardKey: "daily",
    });

    expect(mockGet).toHaveBeenCalledWith(
      "/api/v1/app/leaderboards/daily/top",
      {
        userId: "550e8400-e29b-41d4-a716-446655440000",
        limit: "5",
      },
    );
  });

  it("names VALIDATED_SUBMIT_REQUIRED for validated only boards", () => {
    registerLeaderboardTools(createMockServer());

    const submit = registeredTools.get("horizon_submit_score")!.schema as { description: string };
    expect(submit.description).toContain("VALIDATED_SUBMIT_REQUIRED");
    expect(submit.description).toContain("horizon_submit_validated");

    const list = registeredTools.get("horizon_list_leaderboards")!.schema as { description: string };
    expect(list.description).toContain("validatedOnly");
  });
  it("passes period previous to the V2 top, rank and around paths", async () => {
    registerLeaderboardTools(createMockServer());
    const mockGet = vi.fn().mockResolvedValue({ entries: [], period: { start: "2026-11-23T00:00:00Z", end: "2026-11-30T00:00:00Z" } });
    mockedCreateApiClient.mockReturnValue({ get: mockGet } as any);
    const userId = "550e8400-e29b-41d4-a716-446655440000";

    const top = await registeredTools.get("horizon_get_leaderboard_top")!.handler({ userId, limit: 10, leaderboardKey: "weekly", period: "previous" });
    expect(mockGet).toHaveBeenLastCalledWith("/api/v1/app/leaderboards/weekly/top", { userId, limit: "10", period: "previous" });
    expect(top.structuredContent.period.end).toBe("2026-11-30T00:00:00Z");

    await registeredTools.get("horizon_get_user_rank")!.handler({ userId, leaderboardKey: "weekly", period: "previous" });
    expect(mockGet).toHaveBeenLastCalledWith("/api/v1/app/leaderboards/weekly/rank", { userId, period: "previous" });

    await registeredTools.get("horizon_get_leaderboard_around")!.handler({ userId, range: 5, leaderboardKey: "weekly", period: "current" });
    expect(mockGet).toHaveBeenLastCalledWith("/api/v1/app/leaderboards/weekly/around", { userId, range: "5", period: "current" });
  });

  it("sends no period when it is left out", async () => {
    registerLeaderboardTools(createMockServer());
    const mockGet = vi.fn().mockResolvedValue({ position: 1 });
    mockedCreateApiClient.mockReturnValue({ get: mockGet } as any);
    const userId = "550e8400-e29b-41d4-a716-446655440000";

    await registeredTools.get("horizon_get_user_rank")!.handler({ userId, leaderboardKey: "weekly" });
    expect(mockGet).toHaveBeenCalledWith("/api/v1/app/leaderboards/weekly/rank", { userId });
  });

  it("rejects period without leaderboardKey before calling the server", async () => {
    registerLeaderboardTools(createMockServer());
    const mockGet = vi.fn();
    mockedCreateApiClient.mockReturnValue({ get: mockGet } as any);
    const userId = "550e8400-e29b-41d4-a716-446655440000";

    for (const [name, args] of [
      ["horizon_get_leaderboard_top", { userId, limit: 10, period: "previous" }],
      ["horizon_get_user_rank", { userId, period: "previous" }],
      ["horizon_get_leaderboard_around", { userId, range: 10, period: "previous" }],
    ] as const) {
      const result = await registeredTools.get(name)!.handler(args);
      expect(result.isError, name).toBe(true);
      expect(result.content[0].text).toContain("leaderboardKey");
    }
    expect(mockGet).not.toHaveBeenCalled();
  });

  it("reads the reward of the previous period with the player's session", async () => {
    registerLeaderboardTools(createMockServer());
    const status = { status: "AVAILABLE", rank: 2, values: [{ key: "coins", amount: 500 }], claimableUntil: "2026-12-07T00:00:00Z" };
    const mockGet = vi.fn().mockResolvedValue(status);
    mockedCreateApiClient.mockReturnValue({ get: mockGet } as any);

    const result = await registeredTools.get("horizon_get_leaderboard_reward")!.handler({
      leaderboardKey: "weekly",
      userId: "550e8400-e29b-41d4-a716-446655440000",
      sessionToken: "session-123",
    });

    expect(mockGet).toHaveBeenCalledWith(
      "/api/v1/app/leaderboards/weekly/reward",
      { userId: "550e8400-e29b-41d4-a716-446655440000" },
      { Authorization: "Bearer session-123" },
    );
    expect(JSON.parse(result.content[0].text)).toEqual(status);
  });

  it("claims the reward with only the userId in the body", async () => {
    registerLeaderboardTools(createMockServer());
    const claim = { reward: { status: "CLAIMED" }, alreadyClaimed: true, playerValues: { values: [] } };
    const mockPost = vi.fn().mockResolvedValue(claim);
    mockedCreateApiClient.mockReturnValue({ post: mockPost } as any);

    const result = await registeredTools.get("horizon_claim_leaderboard_reward")!.handler({
      leaderboardKey: "weekly",
      userId: "550e8400-e29b-41d4-a716-446655440000",
      sessionToken: "session-123",
    });

    expect(mockPost).toHaveBeenCalledWith(
      "/api/v1/app/leaderboards/weekly/reward/claim",
      { userId: "550e8400-e29b-41d4-a716-446655440000" },
      { Authorization: "Bearer session-123" },
    );
    expect(JSON.parse(result.content[0].text).alreadyClaimed).toBe(true);
  });

  it("selects the community bonus without changing the rank claim body", async () => {
    registerLeaderboardTools(createMockServer());
    const get = vi.fn().mockResolvedValue({});
    const post = vi.fn().mockResolvedValue({});
    mockedCreateApiClient.mockReturnValue({ get, post } as any);
    const args = { leaderboardKey: "raid", userId: "550e8400-e29b-41d4-a716-446655440000", sessionToken: "session", community: true };
    await registeredTools.get("horizon_get_leaderboard_reward")!.handler(args);
    await registeredTools.get("horizon_claim_leaderboard_reward")!.handler(args);
    expect(get).toHaveBeenCalledWith("/api/v1/app/leaderboards/raid/reward", { userId: args.userId, community: "true" }, expect.anything());
    expect(post).toHaveBeenCalledWith("/api/v1/app/leaderboards/raid/reward/claim?community=true", { userId: args.userId }, expect.anything());
  });

  it("names the reward error codes and the safe repeat claim", () => {
    registerLeaderboardTools(createMockServer());
    const claim = registeredTools.get("horizon_claim_leaderboard_reward")!.schema as { description: string; annotations: { idempotentHint: boolean } };
    for (const code of ["NO_REWARD", "REWARD_NOT_FINAL", "REWARD_CONFLICT", "NO_PREVIOUS_PERIOD"]) {
      expect(claim.description).toContain(code);
    }
    expect(claim.description).toContain("alreadyClaimed");
    expect(claim.description).toContain("expires");
    expect(claim.annotations.idempotentHint).toBe(true);

    const top = registeredTools.get("horizon_get_leaderboard_top")!.schema as { description: string };
    expect(top.description).toContain("NO_PREVIOUS_PERIOD");
  });
});
