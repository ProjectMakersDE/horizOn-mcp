/**
 * Admin tools for leaderboard boards (the named lists of one Project API key).
 *
 * Wrap /api/v1/admin/leaderboards: list, create, get, update and delete a
 * board, and list the reward claims of its previous scoring period (TASK-1168). Score rows of the boards are handled in ./leaderboard.ts.
 * Project-scoped Account Keys reach every call with their own Project API
 * key (sent as apiKeyId); the server answers 404 for a board of another project.
 *
 * All tools require HORIZON_ACCOUNT_API_KEY.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import { objectEffectSchema } from "../shared-object-schemas.js";
import { INT32_MAX } from "../feature-bounds.js";
import {
  getAdminClient,
  noAdminClientResponse,
  jsonResponse,
  errorResponse,
  describeTool,
  ADMIN_AUTH,
  READ_ONLY,
  ADDITIVE_WRITE,
  IDEMPOTENT_WRITE,
  DESTRUCTIVE_WRITE,
} from "./_utils.js";

const BOARDS_PATH = "/api/v1/admin/leaderboards";

const SCOPE =
  "an Account Key with full-account access or the LEADERBOARD feature group; a project-scoped key only for its own projectApiKeyId.";

const BOARD_FIELDS =
  "{id, apiKeyId, key, name, sortOrder (DESC or ASC), isActive, validatedOnly, evidenceTopN, evictionMode (LOWEST or OLDEST), scoreCount, createdAt, updatedAt, period, scoreMode, contributions, nextScoreMode, nextContributions, previousContributions, previousResult}. " +
  "period (left out for boards never scheduled) is {type, weekday, monthDay, hour, current {start, end}, previous {start, end, finalAt, standingsFinal}, rewards (current period), previousRewards, nextRewards (configured), tieRule SHARED_RANK}";

const PERIOD_RULES =
  "Periodic settings apply at the next boundary. Continuous SUM applies immediately. " +
  "Periods reset at a full hour in UTC; equal scores share a rank (1, 1, 3) on boards with a period. Unclaimed rewards expire when the following period ends.";

const PERIOD_ERRORS =
  "400 INVALID_SCHEDULE for a bad period (weekday 1 to 7, monthDay 0 to 28, hour 0 to 23). " +
  "400 INVALID_REWARDS for bad rewardTiers (ranks 1 to 1,000, at most 20 tiers, no overlapping ranges, 1 to 8 existing Player Value keys per tier, amounts above 0).";

const projectApiKeyIdSchema = z
  .string()
  .uuid()
  .describe("UUID of the Project API key the boards belong to (from horizon_admin_projects_list; sent as apiKeyId)");

const optionalProjectApiKeyIdSchema = z
  .string()
  .uuid()
  .optional()
  .describe(
    "UUID of the Project API key the board must belong to (sent as apiKeyId, 404 otherwise). Optional for full-account keys, required for a project-scoped Account Key",
  );

const boardIdSchema = z.string().uuid().describe("UUID of the board (the id field from horizon_admin_leaderboard_boards_list)");

const sortOrderSchema = z.enum(["DESC", "ASC"]);

const periodSchema = z
  .object({
    type: z
      .enum(["CONTINUOUS", "WEEKLY", "MONTHLY"])
      .describe("CONTINUOUS: no reset (removes a schedule). WEEKLY or MONTHLY: the board resets on a schedule"),
    weekday: z.number().int().min(1).max(7).optional().describe("WEEKLY only: reset day, 1 = Monday to 7 = Sunday"),
    monthDay: z
      .number()
      .int()
      .min(0)
      .max(28)
      .optional()
      .describe("MONTHLY only: reset day of the month, 1 to 28, or 0 for the last day"),
    hour: z.number().int().min(0).max(23).optional().describe("Reset hour in UTC, 0 to 23 (default 0)"),
  })
  .describe("Scoring period: when the board resets into a new period. CONTINUOUS removes the schedule");

const rewardTiersSchema = z
  .array(
    z.object({
      from: z.number().int().min(1).max(1000).describe("First final rank of the tier, 1 to 1,000"),
      to: z.number().int().min(1).max(1000).describe("Last final rank of the tier (inclusive), at least from"),
      values: z
        .array(
          z.object({
            key: z.string().min(1).describe("Key of an existing Player Value (see horizon_admin_player_values_*)"),
            amount: z.number().int().positive().describe("Amount credited on claim, above 0"),
          }),
        )
        .min(1)
        .max(8)
        .describe("Player Values credited to every player in this rank range, 1 to 8"),
    }),
  )
  .max(20)
  .describe("Rank rewards per previous period: at most 20 tiers with non-overlapping rank ranges; [] removes all rewards");
const contributionFields = {
  scoreMode: z.enum(["BEST", "SUM"]).optional().describe("BEST by default. SUM adds individual validated hits on a descending board. Without resets set contributions.maxTotal."),
  contributions: z.strictObject({
    maxTotal: z.int().positive().optional().describe("Continuous SUM only. Positive safe integer per player. The last hit is capped."),
    limit: z.strictObject({ max: z.int().positive().max(INT32_MAX), window: z.enum(["UTC_DAY", "PERIOD"]) }).optional(),
    effect: objectEffectSchema.optional(),
    nextValue: z.string().min(1).max(1024).optional(),
    bonus: rewardTiersSchema.element.shape.values.optional(),
  }).refine(rules => !!rules.effect || (!rules.bonus && !rules.nextValue), "A bonus or next value requires a target")
    .refine(rules => rules.maxTotal === undefined || Object.keys(rules).length === 1, "Use maxTotal alone for continuous SUM")
    .optional().describe("SUM settings. An effect needs a project-owned object and SHARED_OBJECTS access. A bonus needs PLAYER_VALUES. Test nextValue with preview."),
};

const evictionModeSchema = z.enum(["LOWEST", "OLDEST"]);

function boardPath(boardId: string, projectApiKeyId?: string): string {
  const path = `${BOARDS_PATH}/${encodeURIComponent(boardId)}`;
  return projectApiKeyId ? `${path}?apiKeyId=${encodeURIComponent(projectApiKeyId)}` : path;
}

export function registerAdminLeaderboardBoardTools(server: McpServer): void {
  server.registerTool(
    "horizon_admin_leaderboard_boards_preview",
    {
      title: "Preview Leaderboard Period",
      description: describeTool({
        summary: "Evaluates the next shared field value against sample period totals without saving a rule.",
        use: "checking a nextValue expression before saving it with horizon_admin_leaderboard_boards_update.",
        avoid: "reading live standings or applying a change to an object.",
        requires: SCOPE,
        effects: "None (read only).",
        returns: "{value}, the calculated integer. INVALID_FORMULA means the input or expression was rejected.",
      }, ADMIN_AUTH),
      inputSchema: {
        projectApiKeyId: projectApiKeyIdSchema,
        formula: z.string().min(1).max(1024).describe("Bounded expression, for example max(total,floor(div(startValue,4)))"),
        inputs: z.strictObject({
          startValue: z.int().nonnegative(), total: z.int().nonnegative(), participants: z.int().nonnegative(),
          highest: z.int().nonnegative(), durationSeconds: z.int().positive(), elapsedSeconds: z.int().nonnegative(),
          goalAt: z.iso.datetime().nullable(),
        }).describe("Example period values. Use null for goalAt if the goal was missed."),
      },
      annotations: READ_ONLY,
    },
    async ({ projectApiKeyId, formula, inputs }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        return jsonResponse(await client.post(`${BOARDS_PATH}/preview`, { apiKeyId: projectApiKeyId, formula, inputs }));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_leaderboard_boards_list",
    {
      title: "List Leaderboard Boards",
      description: describeTool(
        {
          summary: "Lists the leaderboard boards of one Project API key with their settings and score counts.",
          use: "finding a board id or key before changing a board, or checking which boards exist before creating one.",
          avoid: "score rows (use horizon_admin_leaderboard_list) or the ranked view players see (use horizon_get_leaderboard_top).",
          requires: SCOPE,
          effects: "None (read only).",
          returns: `{boards, totalElements}; each board is ${BOARD_FIELDS}. Deleted boards are not listed.`,
        },
        ADMIN_AUTH,
      ),
      inputSchema: { projectApiKeyId: projectApiKeyIdSchema },
      annotations: READ_ONLY,
    },
    async ({ projectApiKeyId }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        return jsonResponse(await client.get(BOARDS_PATH, { apiKeyId: projectApiKeyId }));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_leaderboard_boards_create",
    {
      title: "Create Leaderboard Board",
      description: describeTool(
        {
          summary: "Creates a new named leaderboard board for one Project API key.",
          use: "a game needs another board, for example per level, mode or season; players then submit to it by its key.",
          avoid: "changing an existing board (use horizon_admin_leaderboard_boards_update).",
          requires: SCOPE,
          effects: "Adds one board; it counts against the plan's board limit per Project API key. " + PERIOD_RULES,
          returns: `The created board: ${BOARD_FIELDS}.`,
          errors:
            "403 when the plan's board limit is reached. 409 when the key already exists for this Project API key. 409 EVIDENCE_QUOTA_EXCEEDED when evidenceTopN is above the free evidence slots. 400 for an invalid key or name. " +
            PERIOD_ERRORS,
        },
        ADMIN_AUTH,
      ),
      inputSchema: {
        projectApiKeyId: projectApiKeyIdSchema,
        key: z
          .string()
          .min(1)
          .max(64)
          .regex(/^[a-z0-9_-]+$/)
          .describe("Board key the game submits to: lowercase letters, digits, - and _, at most 64 characters. Cannot be changed later"),
        name: z.string().min(1).max(128).describe("Display name, 1 to 128 characters"),
        sortOrder: sortOrderSchema.default("DESC").describe("DESC: highest score ranks first (default). ASC: lowest first, for times"),
        validatedOnly: z
          .boolean()
          .optional()
          .describe("true: the board only accepts scores from Validated Actions runs (default false)"),
        evidenceTopN: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Validated runs reaching this rank hand in their input log as evidence; 0 = off (default)"),
        evictionMode: evictionModeSchema
          .optional()
          .describe("Row a new player replaces when the score slots are full: LOWEST (default) or OLDEST"),
        period: periodSchema
          .optional()
          .describe("Scoring period: when the board resets (WEEKLY or MONTHLY); leave out or CONTINUOUS for a board that never resets"),
        ...contributionFields,
        rewardTiers: rewardTiersSchema
          .optional()
          .describe("Rank rewards credited per ended period: tiers {from, to, values [{key, amount}]}; leave out for none"),
      },
      annotations: ADDITIVE_WRITE,
    },
    async ({ projectApiKeyId, ...board }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        return jsonResponse(await client.post(BOARDS_PATH, { apiKeyId: projectApiKeyId, ...board }));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_leaderboard_boards_get",
    {
      title: "Get Leaderboard Board",
      description: describeTool(
        {
          summary: "Returns one leaderboard board by its id, with its settings and score count.",
          use: "checking a board's settings before updating it.",
          avoid: "listing all boards (use horizon_admin_leaderboard_boards_list).",
          requires: SCOPE,
          effects: "None (read only).",
          returns: `One board: ${BOARD_FIELDS}.`,
          errors: "404 for an unknown or deleted board, or a board of another projectApiKeyId.",
        },
        ADMIN_AUTH,
      ),
      inputSchema: { boardId: boardIdSchema, projectApiKeyId: optionalProjectApiKeyIdSchema },
      annotations: READ_ONLY,
    },
    async ({ boardId, projectApiKeyId }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        return jsonResponse(await client.get(boardPath(boardId, projectApiKeyId)));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_leaderboard_boards_update",
    {
      title: "Update Leaderboard Board",
      description: describeTool(
        {
          summary: "Changes the settings of one leaderboard board; fields left out stay unchanged. The key cannot be changed.",
          use: "renaming a board, switching it on or off, changing its scoring mode, contributions, period, rank rewards, sort order, validation, evidence or eviction settings.",
          avoid: "removing scores (use horizon_admin_leaderboard_delete) or the board itself (use horizon_admin_leaderboard_boards_delete).",
          requires: SCOPE,
          effects:
            "Saves the given fields at once. isActive false stops new scores. Changing sortOrder reorders the existing ranking. Sending the same values again changes nothing. " +
            PERIOD_RULES +
            " A continuous board that gets a schedule ends its running period at the next boundary.",
          returns: `The updated board: ${BOARD_FIELDS}.`,
          errors:
            "404 for an unknown or deleted board, or a board of another projectApiKeyId. 409 EVIDENCE_QUOTA_EXCEEDED when evidenceTopN is raised above the free evidence slots. " +
            PERIOD_ERRORS,
        },
        ADMIN_AUTH,
      ),
      inputSchema: {
        boardId: boardIdSchema,
        projectApiKeyId: optionalProjectApiKeyIdSchema,
        name: z.string().min(1).max(128).optional().describe("New display name, 1 to 128 characters"),
        sortOrder: sortOrderSchema.optional().describe("DESC: highest first. ASC: lowest first"),
        isActive: z.boolean().optional().describe("false: the board accepts no new scores"),
        validatedOnly: z.boolean().optional().describe("true: only scores from Validated Actions runs"),
        evidenceTopN: z.number().int().min(0).optional().describe("Evidence for runs reaching this rank; 0 = off"),
        evictionMode: evictionModeSchema.optional().describe("LOWEST or OLDEST"),
        period: periodSchema.optional().describe("New scoring period; leave out to keep it, type CONTINUOUS removes the schedule"),
        ...contributionFields,
        rewardTiers: rewardTiersSchema.optional().describe("New rank rewards; leave out to keep them, [] removes all rewards"),
      },
      annotations: IDEMPOTENT_WRITE,
    },
    async ({ boardId, projectApiKeyId, ...changes }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        return jsonResponse(await client.put(boardPath(boardId, projectApiKeyId), changes));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_leaderboard_boards_rewards_list",
    {
      title: "List Leaderboard Reward Claims",
      description: describeTool(
        {
          summary: "Lists the rank reward claims of one board's previous scoring period: who placed where, what they get and whether they claimed it.",
          use: "checking who earned or claimed rewards after a weekly or monthly period ended.",
          avoid:
            "configuring rewards (use horizon_admin_leaderboard_boards_update with rewardTiers) or the score rows of the previous period (use horizon_admin_leaderboard_list with leaderboardId and period previous).",
          requires: SCOPE,
          effects: "None (read only).",
          returns:
            "{period {start, end, finalAt, standingsFinal}, claims: [{userId, username, rank, values [{key, amount}], claimedAt}]}. claimedAt is left out while unclaimed. " +
            "claims stay empty until the standings are final (see finalAt, up to 6 hours after period end).",
          errors: "404 for an unknown or deleted board, or a board of another projectApiKeyId.",
        },
        ADMIN_AUTH,
      ),
      inputSchema: { boardId: boardIdSchema, projectApiKeyId: optionalProjectApiKeyIdSchema },
      annotations: READ_ONLY,
    },
    async ({ boardId, projectApiKeyId }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        const path = `${BOARDS_PATH}/${encodeURIComponent(boardId)}/rewards`;
        return jsonResponse(
          await client.get(path, projectApiKeyId ? { apiKeyId: projectApiKeyId } : undefined),
        );
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_leaderboard_boards_delete",
    {
      title: "Delete Leaderboard Board",
      description: describeTool(
        {
          summary: "Deletes one leaderboard board together with all of its scores.",
          use: "a board is no longer needed, for example a test board or an ended season.",
          avoid: "pausing a board (use horizon_admin_leaderboard_boards_update with isActive false) or removing single scores (use horizon_admin_leaderboard_delete).",
          requires: SCOPE,
          effects:
            "Deletes every score row of the board for good; this cannot be undone. The board disappears from the lists and no longer accepts scores. A second call fails with 404.",
          returns: "{boardId, deleted: true}.",
          errors: "404 for an unknown or already deleted board, or a board of another projectApiKeyId.",
        },
        ADMIN_AUTH,
      ),
      inputSchema: { boardId: boardIdSchema, projectApiKeyId: optionalProjectApiKeyIdSchema },
      annotations: DESTRUCTIVE_WRITE,
    },
    async ({ boardId, projectApiKeyId }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        await client.delete(boardPath(boardId, projectApiKeyId));
        return jsonResponse({ boardId, deleted: true });
      } catch (e) {
        return errorResponse(e);
      }
    },
  );
}
