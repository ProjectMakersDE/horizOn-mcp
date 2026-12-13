/**
 * Admin tools for the Sign in with Apple configuration of a Project API key.
 *
 * Wraps /api/v1/admin/api-keys/{apiKeyId}/apple-config (GET, PUT, DELETE)
 * and .../apple-config/test (POST) of horizOn-Server. The server maps the
 * prefix to the account-key feature group PROJECTS; project-scoped Account
 * Keys reach these paths for their own Project API key. Only public
 * identifiers are stored (Team ID, Services ID, Bundle ID), no private key.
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
  "{appleSignInEnabled, appleTeamId, appleServiceId, appleBundleId (each string or null), appleUpdatedAt (or null before the first change)}";

const NOT_FOUND =
  "404 for an unknown projectApiKeyId: list the ids with horizon_admin_projects_list. 403 when the id belongs to another account, or when a project-scoped Account Key names another project.";

const projectApiKeyIdSchema = z
  .string()
  .uuid()
  .describe("id (UUID) of the Project API key, from horizon_admin_projects_list");

function appleConfigPath(projectApiKeyId: string): string {
  return `/api/v1/admin/api-keys/${encodeURIComponent(projectApiKeyId)}/apple-config`;
}

export function registerAdminAppleConfigTools(server: McpServer): void {
  server.registerTool(
    "horizon_admin_apple_config_get",
    {
      title: "Get Apple Config",
      description: describeTool(
        {
          summary:
            "Returns the Sign in with Apple configuration of a Project API key: the switch and the Apple Team ID, Services ID and Bundle ID.",
          use: "checking why Apple sign in answers APPLE_NOT_CONFIGURED, or reading the current values before horizon_admin_apple_config_set.",
          avoid: "validating the values (use horizon_admin_apple_config_test).",
          requires: SCOPE,
          effects: "None (read only).",
          returns: `${CONFIG_FIELDS}. A project that was never configured answers appleSignInEnabled false and null identifiers.`,
          errors: NOT_FOUND,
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
        return jsonResponse(await client.get(appleConfigPath(projectApiKeyId)));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_apple_config_set",
    {
      title: "Set Apple Config",
      description: describeTool(
        {
          summary:
            "Replaces the Sign in with Apple configuration of a Project API key with the values passed.",
          use: "turning Apple sign in on or off, or setting the Apple Team ID, Services ID (web) and Bundle ID (iOS).",
          avoid: "clearing every value (use horizon_admin_apple_config_delete).",
          requires:
            SCOPE +
            " appleSignInEnabled true needs appleServiceId or appleBundleId (the audience of the player's Apple identity token).",
          effects:
            "Full replace: appleTeamId, appleServiceId and appleBundleId that are omitted or empty are stored as null. Read the current values with horizon_admin_apple_config_get and pass every value to keep. The next Apple sign in uses the new values. Repeating the same call changes nothing more.",
          returns: `The stored configuration: ${CONFIG_FIELDS}.`,
          errors:
            NOT_FOUND +
            " 400 (error \"Validation failed\") when appleTeamId is not 10 upper case letters or digits, a Services ID or Bundle ID is not a reverse-domain identifier, or appleSignInEnabled is true without either of them.",
        },
        ADMIN_AUTH,
      ),
      inputSchema: {
        projectApiKeyId: projectApiKeyIdSchema,
        appleSignInEnabled: z
          .boolean()
          .describe("true enables Sign in with Apple for this project, false disables it. Required on every call"),
        appleTeamId: z
          .string()
          .max(10)
          .optional()
          .describe("Apple Developer Team ID, 10 upper case letters or digits, e.g. ABCDE12345. Omit to store none"),
        appleServiceId: z
          .string()
          .max(255)
          .optional()
          .describe("Services ID for Sign in with Apple on the web, reverse-domain, e.g. com.studio.game.web. Omit to store none"),
        appleBundleId: z
          .string()
          .max(255)
          .optional()
          .describe("Bundle ID of the iOS or macOS app, reverse-domain, e.g. com.studio.game. Omit to store none"),
      },
      annotations: DESTRUCTIVE_WRITE,
    },
    async ({ projectApiKeyId, appleSignInEnabled, appleTeamId, appleServiceId, appleBundleId }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        const body: Record<string, unknown> = { appleSignInEnabled };
        if (appleTeamId !== undefined) body.appleTeamId = appleTeamId;
        if (appleServiceId !== undefined) body.appleServiceId = appleServiceId;
        if (appleBundleId !== undefined) body.appleBundleId = appleBundleId;
        return jsonResponse(await client.put(appleConfigPath(projectApiKeyId), body));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_apple_config_test",
    {
      title: "Test Apple Config",
      description: describeTool(
        {
          summary:
            "Checks the stored Sign in with Apple configuration of a Project API key locally on the server, optionally against the audience of a sample identity token.",
          use: "after horizon_admin_apple_config_set, or when Apple sign in fails with APPLE_NOT_CONFIGURED or INVALID_APPLE_TOKEN.",
          avoid: "reading the configuration (use horizon_admin_apple_config_get).",
          requires: SCOPE,
          effects:
            "None. The server checks only formats and, with sampleIdentityToken, whether its aud claim matches the Services ID or Bundle ID. No call to Apple, no signature check.",
          returns:
            "{configValid, messages}. messages lists each finding in plain words, e.g. \"Team ID format OK\" or \"Apple Sign-In is currently disabled for this API key\" (configValid false while disabled).",
          errors: NOT_FOUND + " 400 (error \"Validation failed\") when sampleIdentityToken is not a JWT.",
        },
        ADMIN_AUTH,
      ),
      inputSchema: {
        projectApiKeyId: projectApiKeyIdSchema,
        sampleIdentityToken: z
          .string()
          .max(8192)
          .optional()
          .describe("Optional Apple identity token (JWT) from a test sign in; only its aud claim is compared with the configured ids. Omit to check the formats only"),
      },
      annotations: READ_ONLY,
    },
    async ({ projectApiKeyId, sampleIdentityToken }) => {
      const client = getAdminClient();
      if (!client) return noAdminClientResponse();
      try {
        const body = sampleIdentityToken !== undefined ? { sampleIdentityToken } : {};
        return jsonResponse(await client.post(`${appleConfigPath(projectApiKeyId)}/test`, body));
      } catch (e) {
        return errorResponse(e);
      }
    },
  );

  server.registerTool(
    "horizon_admin_apple_config_delete",
    {
      title: "Remove Apple Config",
      description: describeTool(
        {
          summary:
            "Disables Sign in with Apple for a Project API key and clears its Team ID, Services ID and Bundle ID.",
          use: "turning Apple sign in off for a project and removing its identifiers.",
          avoid: "only pausing Apple sign in while keeping the ids (use horizon_admin_apple_config_set with appleSignInEnabled false and the current ids).",
          requires: SCOPE,
          effects:
            "Apple sign in answers APPLE_NOT_CONFIGURED from now on. Players who already signed in with Apple keep their accounts. The cleared ids can be set again with horizon_admin_apple_config_set. Repeating the call changes nothing more.",
          returns: "{projectApiKeyId, deleted: true}.",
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
        await client.delete(appleConfigPath(projectApiKeyId));
        return jsonResponse({ projectApiKeyId, deleted: true });
      } catch (e) {
        return errorResponse(e);
      }
    },
  );
}
