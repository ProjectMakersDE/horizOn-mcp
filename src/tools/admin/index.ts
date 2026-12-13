import { registerAdminMarketplaceTools } from "./marketplace.js";
import { registerAdminChatTools } from "./chat.js";
import { registerAdminMatchesTools } from "./matches.js";
/**
 * Admin-tool registration entry point.
 *
 * Returns true when HORIZON_ACCOUNT_API_KEY is configured and admin tools
 * were registered. Returns false otherwise so the server can stay quiet
 * about an unconfigured admin surface.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createAdminApiClientFromEnv } from "../admin-api-client.js";
import { registerAdminProjectsTools } from "./projects.js";
import { registerAdminSteamConfigTools } from "./steam-config.js";
import { registerAdminAppleConfigTools } from "./apple-config.js";
import { registerAdminRemoteConfigTools } from "./remote-config.js";
import { registerAdminLocalizationTools } from "./localization.js";
import { registerAdminNewsTools } from "./news.js";
import { registerAdminEmailTemplatesTools } from "./email-templates.js";
import { registerAdminGiftCodesTools } from "./gift-codes.js";
import { registerAdminUsersTools } from "./users.js";
import { registerAdminLeaderboardTools } from "./leaderboard.js";
import { registerAdminLeaderboardBoardTools } from "./leaderboard-boards.js";
import { registerAdminCloudSaveTools } from "./cloud-save.js";
import { registerAdminFeedbackTools } from "./feedback.js";
import { registerAdminUserLogsTools } from "./user-logs.js";
import { registerAdminCrashesTools } from "./crashes.js";
import { registerAdminSmtpTools } from "./smtp.js";
import { registerAdminValidatedActionsTools } from "./validated-actions.js";
import { registerAdminValidatedActionsConfigTools } from "./validated-actions-config.js";
import { registerAdminInboxTools } from "./inbox.js";
import { registerAdminStatisticsTools } from "./statistics.js";
import { registerAdminFriendsTools } from "./friends.js";
import { registerAdminItemsTools } from "./items.js";
import { registerAdminSharedObjectsTools } from "./shared-objects.js";
import { registerAdminGroupsTools } from "./groups.js";
import { registerAdminAchievementsTools } from "./achievements.js";
import { registerAdminPlayerValuesTools } from "./player-values.js";

export function registerAllAdminTools(server: McpServer): boolean {
  const client = createAdminApiClientFromEnv();
  if (!client) {
    return false;
  }

  registerAdminProjectsTools(server);
  registerAdminSteamConfigTools(server);
  registerAdminAppleConfigTools(server);
  registerAdminRemoteConfigTools(server);
  registerAdminLocalizationTools(server);
  registerAdminNewsTools(server);
  registerAdminEmailTemplatesTools(server);
  registerAdminGiftCodesTools(server);
  registerAdminUsersTools(server);
  registerAdminLeaderboardTools(server);
  registerAdminLeaderboardBoardTools(server);
  registerAdminCloudSaveTools(server);
  registerAdminFeedbackTools(server);
  registerAdminUserLogsTools(server);
  registerAdminCrashesTools(server);
  registerAdminSmtpTools(server);
  registerAdminValidatedActionsTools(server);
  registerAdminValidatedActionsConfigTools(server);
  registerAdminStatisticsTools(server);
  registerAdminAchievementsTools(server);
  registerAdminFriendsTools(server);
  registerAdminGroupsTools(server);
  registerAdminItemsTools(server);
  registerAdminSharedObjectsTools(server);
  registerAdminMatchesTools(server);
  registerAdminChatTools(server);
  registerAdminMarketplaceTools(server);
  registerAdminInboxTools(server);
  registerAdminPlayerValuesTools(server);

  return true;
}
