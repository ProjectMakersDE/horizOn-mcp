/**
 * Admin tools for the Steam Integration configuration of a Project API key.
 *
 * Wraps /api/v1/admin/api-keys/{apiKeyId}/steam-config (GET, PUT) and
 * .../steam-config/test (POST) of horizOn-Server (TASK-1191). The server
 * maps the prefix to the account-key feature group PROJECTS; project-scoped
 * Account Keys reach these paths for their own Project API key.
 *
 * The publisher Web API key is write only: it is accepted as input of
 * horizon_admin_steam_config_set, sent once in the PUT body and never
 * returned or logged. Responses carry only publisherKeySet and the last
 * four characters as publisherKeyHint.
 *
 * The server has no DELETE for this path. horizon_admin_steam_config_delete
 * sends {enabled: false, publisherKey: ""}, which disables Steam and removes
 * the stored key; App ID and the two switches stay stored.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import {
  getAdminClient,
  noAdminClientResponse,
  jsonResponse,
  errorResponse,
  describeTool,
  ADMIN_AUTH,
  READ_ONLY,
  DESTRUCTIVE_WRITE,
} from "./_utils.js";

const SCOPE =
  "projectApiKeyId from horizon_admin_projects_list; an Account Key with full-account access or the PROJECTS feature group, or a project-scoped Account Key for its own Project API key. Every tier.";

const CONFIG_FIELDS =
  "{enabled, appId (number or null), publisherKeySet, publisherKeyHint (last four characters or null), requireOwnership, autoFriends, updatedAt (or null before the first change)}";

const NOT_FOUND =
  "404 for an unknown projectApiKeyId: list the ids with horizon_admin_projects_list. 403 when the id belongs to another account, or when a project-scoped Account Key names another project.";

const CONFIG_INVALID =
  "400 STEAM_CONFIG_INVALID when appId is below 1, publisherKey is not 32 hexadecimal characters, or enabled would be true without App ID and publisher key: send the missing values.";

const STORAGE_UNAVAILABLE =
  "503 STEAM_SECRET_STORAGE_UNAVAILABLE when the server has no key ring for secrets, or a stored publisher key no longer decrypts: enter the key again with horizon_admin_steam_config_set, or ask the horizOn operators if it persists.";

const projectApiKeyIdSchema = z
  .string()
  .uuid()
  .describe("id (UUID) of the Project API key, from horizon_admin_projects_list");

function steamConfigPath(projectApiKeyId: string): string {
  return `/api/v1/admin/api-keys/${encodeURIComponent(projectApiKeyId)}/steam-config`;
}

/** The server never returns the key. Drop the field anyway, should a response ever carry it. */
function withoutPublisherKey(result: unknown): unknown {
  if (result && typeof result === "object" && !Array.isArray(result) && "publisherKey" in result) {
    const { publisherKey: _secret, ...rest } = result as Record<string, unknown>;
    return rest;
  }
  return result;
}

export function registerAdminSteamConfigTools(server: McpServer): void {
  server.registerTool(
    "horizon_admin_steam_config_get",
    {
      title: "Get Steam Config",
      description: describeTool(
        {
          summary:
            "Returns the Steam Integration configuration of a Project API key: whether Steam sign in is enabled, the Steam App ID, whether a publisher Web API key is stored, and the two switches.",
          use: "checking why Steam sign in answers STEAM_NOT_CONFIGURED, or reading the current values before horizon_admin_steam_config_set.",
          avoid: "checking the stored key against Valve (use horizon_admin_steam_config_test).",
          requires: SCOPE,
          effects: "None (read only).",
          returns:
            `${CONFIG_FIELDS}. The publisher key itself is never returned. A project that was never configured answers enabled false, appId null and publisherKeySet false.`,
          errors: NOT_FOUND + " " + STORAGE_UNAVAILABLE,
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
        const result = await client.get(steamConfigPath(projectApiKeyId));
        return jsonResponse(withoutPublisherKey(result));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_steam_config_set",
    {
      title: "Set Steam Config",
      description: describeTool(
        {
          summary:
            "Changes the Steam Integration configuration of a Project API key. Only the fields passed change; every omitted field keeps its stored value.",
          use: "turning Steam sign in on or off, setting the Steam App ID, storing or replacing the studio's publisher Web API key, or changing requireOwnership and autoFriends.",
          avoid: "disabling Steam and removing the stored key in one step (use horizon_admin_steam_config_delete).",
          requires:
            SCOPE +
            " enabled true needs an App ID and a publisher key, either passed here or already stored. The publisher key is a Steamworks publisher Web API key (32 hexadecimal characters) of the studio that owns the App ID.",
          effects:
            "Stores the values on the Project API key at once; the next Steam sign in uses them. publisherKey is encrypted on the server and can never be read back: only publisherKeySet and the last four characters are returned. An empty publisherKey removes the stored key. Repeating the same call changes nothing more.",
          returns: `The updated configuration: ${CONFIG_FIELDS}. The publisher key is never part of the result.`,
          errors: NOT_FOUND + " " + CONFIG_INVALID + " " + STORAGE_UNAVAILABLE,
        },
        ADMIN_AUTH,
      ),
      inputSchema: {
        projectApiKeyId: projectApiKeyIdSchema,
        enabled: z
          .boolean()
          .optional()
          .describe("true enables Steam sign in and link for this project, false disables them. Omit to keep the current value"),
        appId: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe("Steam App ID of the game, a positive integer (480 is Valve's Spacewar test app). Omit to keep the stored App ID; it cannot be cleared"),
        publisherKey: z
          .string()
          .regex(/^(?:[0-9A-Fa-f]{32})?$/, "32 hexadecimal characters, or an empty string to remove the stored key")
          .optional()
          .describe(
            "Steamworks publisher Web API key, 32 hexadecimal characters. Write only: never returned, never shown again. Omit to keep the stored key, pass an empty string to remove it",
          ),
        requireOwnership: z
          .boolean()
          .optional()
          .describe("true rejects Steam accounts that do not own the game (STEAM_NOT_OWNED). Omit to keep the current value"),
        autoFriends: z
          .boolean()
          .optional()
          .describe("true lets a Steam friend match befriend the matched players automatically. Omit to keep the current value"),
      },
      annotations: DESTRUCTIVE_WRITE,
    },
    async ({ projectApiKeyId, enabled, appId, publisherKey, requireOwnership, autoFriends }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        const body: Record<string, unknown> = {};
        if (enabled !== undefined) body.enabled = enabled;
        if (appId !== undefined) body.appId = appId;
        if (publisherKey !== undefined) body.publisherKey = publisherKey;
        if (requireOwnership !== undefined) body.requireOwnership = requireOwnership;
        if (autoFriends !== undefined) body.autoFriends = autoFriends;
        const result = await client.put(steamConfigPath(projectApiKeyId), body);
        return jsonResponse(withoutPublisherKey(result));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_steam_config_test",
    {
      title: "Test Steam Config",
      description: describeTool(
        {
          summary:
            "Checks the stored publisher Web API key and App ID of a Project API key at Valve with one read only call (the dashboard's test button).",
          use: "after horizon_admin_steam_config_set, or when Steam sign in fails, to learn whether Valve accepts the key and whether the App ID belongs to it.",
          avoid: "reading the configuration (use horizon_admin_steam_config_get).",
          requires: SCOPE + " It tests the stored values; nothing is passed in.",
          effects: "No change on horizOn. One read only request from the horizOn server to Valve's Web API.",
          returns:
            "{ok, result}. result is OK (ok true), APP_NOT_IN_KEY (Valve accepts the key, but the App ID is not one of its apps: check the App ID), KEY_REJECTED (Valve refused the key: store a new one), UNAVAILABLE (Valve could not be asked: retry later) or NOT_CONFIGURED (App ID or publisher key missing: set them first). The test does not check enabled.",
          errors: NOT_FOUND + " " + STORAGE_UNAVAILABLE,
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
        const result = await client.post(`${steamConfigPath(projectApiKeyId)}/test`);
        return jsonResponse(result);
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_steam_config_delete",
    {
      title: "Remove Steam Config",
      description: describeTool(
        {
          summary:
            "Disables Steam Integration for a Project API key and removes its stored publisher Web API key.",
          use: "turning Steam off for a project for good, or wiping a leaked publisher key from horizOn.",
          avoid: "only pausing Steam while keeping the key (use horizon_admin_steam_config_set with enabled false).",
          requires: SCOPE,
          effects:
            "Sends {enabled: false, publisherKey: \"\"}: Steam sign in and link answer STEAM_NOT_CONFIGURED from now on, and the encrypted key is deleted (it cannot be restored, store it again with horizon_admin_steam_config_set). The server has no way to clear the App ID: appId, requireOwnership and autoFriends stay stored. Players who already signed in with Steam keep their accounts and steamId. Repeating the call changes nothing more.",
          returns: `The resulting configuration: ${CONFIG_FIELDS}, with enabled false and publisherKeySet false.`,
          errors: NOT_FOUND,
        },
        ADMIN_AUTH,
      ),
      inputSchema: { projectApiKeyId: projectApiKeyIdSchema },
      annotations: DESTRUCTIVE_WRITE,
    },
    async ({ projectApiKeyId }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        const result = await client.put(steamConfigPath(projectApiKeyId), { enabled: false, publisherKey: "" });
        return jsonResponse(withoutPublisherKey(result));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );
}
