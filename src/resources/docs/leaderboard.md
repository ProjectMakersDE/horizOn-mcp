# Leaderboards

## Overview

A board ranks one entry per player. With the default **BEST**, the better score wins, higher for DESC and lower for ASC. With **SUM**, the server adds validated contributions until the weekly or monthly reset, or up to a per-player maximum without resets.

For a continuous board use `"validatedOnly": true, "sortOrder": "DESC", "scoreMode": "SUM", "contributions": {"maxTotal": 100}` without a schedule. Set the per-run `maxScore` separately. Send individual scores. At 90, submitting 30 credits 10 and returns 100. Further hits return `CONTRIBUTION_LIMIT`. An accepted retry with the same ticket returns its original receipt. Existing scores count immediately. The cap must cover them. When account slots are full, existing rows continue scoring and new rows wait for space. Period limits and shared goals require a weekly or monthly board.

## Endpoints

The legacy singular endpoints target the default board. For multiple boards, first list available boards and pass the returned board `key` to the V2 endpoints.

### List Boards

**`GET /api/v1/app/leaderboards`**

Returns the leaderboard boards configured for the app API key.

**Response (200):**

```json
{
  "boards": [
    {
      "key": "weekly",
      "name": "Weekly",
      "sortOrder": "DESC",
      "isActive": true,
      "scoreCount": 10,
      "validatedOnly": false
    }
  ],
  "totalElements": 1
}
```

`validatedOnly: true` marks a board that only accepts server-checked runs (see [Validated only boards](#validated-only-boards)).

### Multi-Board Endpoints

Use these endpoints with a board key from `GET /api/v1/app/leaderboards`:

| Operation | Endpoint |
|-----------|----------|
| Submit score | `POST /api/v1/app/leaderboards/{boardKey}/submit` |
| Top entries | `GET /api/v1/app/leaderboards/{boardKey}/top?userId={userId}&limit={limit}` |
| User rank | `GET /api/v1/app/leaderboards/{boardKey}/rank?userId={userId}` |
| Around user | `GET /api/v1/app/leaderboards/{boardKey}/around?userId={userId}&range={range}` |

### Submit Score

**`POST /api/v1/app/leaderboard/submit`**

Submits a score for the authenticated user. Only updates if the score is higher than the previous best.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | Yes | The user's ID |
| `score` | number | Yes | Score value (positive integer) |
| `leaderboardKey` | string | No | Optional named board key for V2 calls |

**Headers:** `X-API-Key` and `Authorization: Bearer <accessToken>` of the signed-in player.

A score has no `metadata` field; the server ignores unknown fields. Per-player display data (avatar, frame, badges) lives in the player profile instead.

**Response (200):**

```json
{
  "success": true
}
```

On a board with `validatedOnly: true` this call answers `403` with `"code": "VALIDATED_SUBMIT_REQUIRED"` and writes nothing. Do not retry; submit through Validated Actions instead.

A player a moderator banned from the board gets `403` with `"code": "PLAYER_BANNED"` (from this submit and from the validated submit). Rows hidden by a ban or a shadow ban stay visible to their own player only: top, around and rank skip them for everyone else and count only the rows the caller sees.

### Validated only boards

A board can be switched to **validated only** in the Dashboard. It then accepts scores only from a server-checked run: the game starts a run (`POST /api/v1/app/validated-actions/runs`, single-use ticket with a server seed), plays, and submits score plus the SHA-256 of its input log (`POST /api/v1/app/validated-actions/submit`). The server checks its rules (score limits, minimum duration, score per second, stage rules) before it writes. The normal submit answers `403 VALIDATED_SUBMIT_REQUIRED`. Details: `horizon://docs/validated-actions`. MCP tools: `horizon_start_run`, `horizon_submit_validated`.

---

### Get Top Entries

**`GET /api/v1/app/leaderboard/top?userId={userId}&limit={limit}`**

Returns the top entries on the leaderboard.

**Query Parameters:**

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | Yes | The requesting user's ID |
| `limit` | number | No | Number of entries (default 10, max 100) |

**Response (200):**

```json
{
  "entries": [
    {
      "position": 1,
      "username": "TopPlayer",
      "score": 50000,
      "profile": { "avatarId": "avatar.zombie_07", "frameId": "frame.gold", "badges": ["badge.supporter"] }
    },
    {
      "position": 2,
      "username": "Runner-Up",
      "score": 45000,
      "profile": { "avatarId": null, "frameId": null, "badges": [] }
    }
  ]
}
```

Every entry carries `profile` (always present): the player's avatar, frame and up to three badges, as cosmetic IDs from the project's catalog (`null` or `[]` when not set). Treat IDs your game does not know as "not set". See `horizon://docs/player-profile`.

---

### Get User Rank

**`GET /api/v1/app/leaderboard/rank?userId={userId}`**

Returns the current user's position on the leaderboard.

**Query Parameters:**

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | Yes | The user's ID |

**Response (200):**

```json
{
  "position": 42,
  "username": "MyPlayer",
  "score": 12500,
  "profile": { "avatarId": "avatar.zombie_07", "frameId": null, "badges": [] }
}
```

---

### Get Entries Around User

**`GET /api/v1/app/leaderboard/around?userId={userId}&range={range}`**

Returns entries around the user's position (players ranked near them).

**Query Parameters:**

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | Yes | The user's ID |
| `range` | number | No | Number of entries before and after (default 10) |

**Response (200):**

```json
{
  "entries": [
    { "position": 41, "username": "NearbyPlayer", "score": 12800, "profile": { "avatarId": null, "frameId": null, "badges": [] } },
    { "position": 42, "username": "MyPlayer", "score": 12500, "profile": { "avatarId": "avatar.zombie_07", "frameId": null, "badges": [] } },
    { "position": 43, "username": "NearbyPlayer2", "score": 12200, "profile": { "avatarId": null, "frameId": null, "badges": [] } }
  ]
}
```

## Scoring Periods And Rewards

A named board can reset on a schedule and pay rank rewards in Player Values for each ended period. Both are set in the Dashboard or with the admin tools `horizon_admin_leaderboard_boards_create` and `horizon_admin_leaderboard_boards_update` (`period`, `rewardTiers`).

### Validated contributions

On a new board, pass these settings to `horizon_admin_leaderboard_boards_create` together with `projectApiKeyId`, `key` and `name`. The REST equivalent is `POST /api/v1/admin/leaderboards` with `apiKeyId`. A simple periodic SUM board needs only the mode, period, descending order and validated submissions. The example adds five accepted contributions per UTC day, one protected number and a bonus.

```json
{
  "sortOrder": "DESC", "validatedOnly": true, "scoreMode": "SUM",
  "period": { "type": "WEEKLY", "weekday": 1, "hour": 0 },
  "contributions": {
    "limit": { "max": 5, "window": "UTC_DAY" },
    "effect": {
      "collection": "goals", "objectId": "27d2e921-c9a7-4e88-bf8e-fbcffa3f2799",
      "field": "remaining", "format": "integer", "operation": "SUBTRACT",
      "source": "SCORE", "min": 0, "max": 9007199254740991, "boundary": "CLAMP"
    },
    "nextValue": "max(96000,if(eq(participants,0),startValue,if(reached,if(eq(elapsedSeconds,0),mul(4,startValue),min(mul(4,startValue),floor(div(mul(startValue,durationSeconds),elapsedSeconds)))),max(total,floor(div(startValue,4))))))",
    "bonus": [{ "key": "crystals", "amount": 25 }]
  }
}
```

Use a real project-owned [Shared Object](shared-objects.md) and existing Player Value keys. Configure `maxScore` per run under [Validated Actions](validated-actions.md). To change an existing board, first ensure it accepts only validated descending scores. Set a weekly or monthly schedule and submit the full replacement `contributions` with `horizon_admin_leaderboard_boards_update`. `nextScoreMode` and `nextContributions` apply at the next boundary. Set `scoreMode` to `BEST` to stop at the next boundary. A limit window of `PERIOD` counts the entire period. The ticket start time selects the day and period.

Bind each ticket to the board using `horizon_start_run`. Send one positive integer via `horizon_submit_validated`. For 150, 230, 170, 320 and 180 accepted in full, `bestScore` becomes 150, 380, 550, 870 and 1050. A player with 900 ranks second. At the next Monday boundary the new standings start empty. If a valid ticket is still open, the old period accepts it until expiry. When the same field is reused, wait for settlement before starting a new run.

Use `horizon_admin_leaderboard_boards_preview` with `projectApiKeyId`, `formula` and `inputs` before saving. The sample above doubles 480000 after a win at 84 of 168 hours, caps an immediate win at 1920000, keeps 360000 after that much progress on failure and keeps the original value when nobody contributes. The minimum is 96000. Inputs are `startValue`, `total`, `participants`, `highest`, `durationSeconds`, `elapsedSeconds` and an ISO `goalAt` or null. Use `average` and `reached` in expressions. The allowed functions are `if`, `eq`, `lt`, `gt`, `add`, `sub`, `mul`, `div`, `min`, `max`, `floor`, `ceil` and `round`. The final result must be a nonnegative safe integer within the target bounds. `previousResult` includes the inputs, the next value when applicable and any fallback error.

### Schedule

| Field | Values | Meaning |
|-------|--------|---------|
| `type` | `CONTINUOUS`, `WEEKLY`, `MONTHLY` | `CONTINUOUS` never resets (on update it removes the schedule) |
| `weekday` | 1 to 7 | `WEEKLY` reset day, Monday = 1 |
| `monthDay` | 1 to 28, or 0 | `MONTHLY` reset day, 0 = last day of the month |
| `hour` | 0 to 23 | Reset hour in UTC (default 0) |

Periods reset at a full hour in UTC. A change of schedule or rewards applies from the next period on: the running period keeps its end and its frozen reward tiers. Only the current and the previous period keep score rows. On boards with a period, equal scores share a rank (1, 1, 3) in lists and for rewards.

`GET /api/v1/app/leaderboards` carries `period` on every board that has or had a schedule: `type`, `weekday`, `monthDay`, `hour`, `current {start, end}`, `previous {start, end, finalAt, standingsFinal}`, `rewards` (current period), `previousRewards`, `nextRewards` and `tieRule: "SHARED_RANK"`. Each reward tier is `{from, to, values: [{key, amount}]}`.

### Reading the previous period

`top`, `rank` and `around` of the multi-board endpoints take `period=current` (default) or `period=previous`. The legacy default-board endpoints do not. Responses of boards with a schedule carry `period: {start, end}` (ISO-8601, UTC; `start` null means since the schedule began, `end` null means no end). `period=previous` on a board without an ended period answers `404` with `"code": "NO_PREVIOUS_PERIOD"`. MCP: pass `period` with `leaderboardKey` to `horizon_get_leaderboard_top`, `horizon_get_user_rank` and `horizon_get_leaderboard_around`.

### Rewards

For a successful shared goal, a player with a positive contribution can claim a separate bonus even outside the top 1000. Set `community: true` on the two tools below, or add `community=true` to the query string on either route. The server uses the authenticated player and pays each reward once in the following period. A repeated claim reports `alreadyClaimed`. Omit the option for rank rewards.

BEST can wait for the configured ticket lifetime. SUM waits only until the latest outstanding bound ticket expires, at most six hours. Then the server fixes the final ranks and the reward of every player in a tier. The client never sends rank or amounts.

| Operation | Endpoint | MCP tool |
|-----------|----------|----------|
| Reward status | `GET /api/v1/app/leaderboards/{boardKey}/reward?userId={userId}` | `horizon_get_leaderboard_reward` |
| Claim | `POST /api/v1/app/leaderboards/{boardKey}/reward/claim` with `{userId}` | `horizon_claim_leaderboard_reward` |

Both need the player's session (`Authorization: Bearer <accessToken>`).

The status is one of `NONE` (no previous period or no rank in a tier), `PENDING` (not final yet, see `finalAt`), `AVAILABLE` (claim before `claimableUntil`) and `CLAIMED` (`claimedAt`). It also carries `period`, `rank` and `values` when they apply.

```json
{
  "status": "AVAILABLE",
  "period": { "start": "2026-11-23T00:00:00Z", "end": "2026-11-30T00:00:00Z", "finalAt": "2026-11-30T06:00:00Z", "standingsFinal": true },
  "rank": 2,
  "values": [{ "key": "coins", "amount": 500 }],
  "claimableUntil": "2026-12-07T00:00:00Z"
}
```

A claim answers `{reward, alreadyClaimed, playerValues}`, where `playerValues` is the player's value state after the claim (same object as `GET /api/v1/app/player-values`). A repeated claim is safe: `alreadyClaimed: true`, nothing is credited again. Unclaimed rewards expire when the following period ends.

| Status | Code | Meaning |
|--------|------|---------|
| 404 | `NO_REWARD` | Nothing to claim (no rank in a tier) |
| 404 | `NO_PREVIOUS_PERIOD` | The board has no ended period yet |
| 409 | `REWARD_NOT_FINAL` | Standings not final yet: retry after `finalAt` |
| 409 | `REWARD_CONFLICT` | A parallel claim ran at the same moment: retrying is safe |
| 429 | | Rate limited like submit: wait for `Retry-After` |

A validated run whose period standings are already final answers `409 PERIOD_CLOSED`; do not retry it.

Admin: `horizon_admin_leaderboard_boards_rewards_list` lists the reward claims of the previous period, `horizon_admin_leaderboard_list` with `leaderboardId` and `period: "previous"` lists its score rows.

## Code Examples

### Godot (GDScript)

```gdscript
# Submit a score (only updates if higher than previous best)
await Horizon.leaderboard.submitScore(1000)

# Submit to a named board
await Horizon.leaderboard.submitScore(1000, "weekly")

# Get top 10 players
var top: Array[HorizonLeaderboardEntry] = await Horizon.leaderboard.getTop(10)
for entry in top:
    print("#%d %s: %d" % [entry.position, entry.username, entry.score])
    # entry.profile.avatarId, entry.profile.frameId, entry.profile.badges ("" / [] when not set)

# Get current user's rank
var myRank: HorizonLeaderboardEntry = await Horizon.leaderboard.getRank()
print("My rank: #%d (Score: %d)" % [myRank.position, myRank.score])

# Get entries around the user's position
var around: Array[HorizonLeaderboardEntry] = await Horizon.leaderboard.getAround(5)

# List boards
var boards: Array[Dictionary] = await Horizon.leaderboard.listBoards()

# Use caching (enabled by default)
var cached_top = await Horizon.leaderboard.getTop(10, true)  # uses cache
var fresh_top = await Horizon.leaderboard.getTop(10, false)  # forces refresh

# Clear cache manually
Horizon.leaderboard.clearCache()

# Listen for events
Horizon.leaderboard.score_submitted.connect(func(score): print("Submitted: %d" % score))
Horizon.leaderboard.top_entries_loaded.connect(func(entries): print("Loaded %d entries" % entries.size()))
```

### Unity (C#)

```csharp
using PM.horizOn.Cloud.Manager;

// Submit score
await LeaderboardManager.Instance.SubmitScore(12500);

// Submit to a named board
await LeaderboardManager.Instance.SubmitScore(12500, boardKey: "weekly");

// Get top 10 players
var top = await LeaderboardManager.Instance.GetTop(10);
foreach (var entry in top)
{
    Debug.Log($"#{entry.position} {entry.username}: {entry.score}");
    // entry.profile.avatarId, entry.profile.frameId, entry.profile.badges (check entry.profile.HasAvatar)
}

// Get your rank
var rank = await LeaderboardManager.Instance.GetRank();
Debug.Log($"My rank: #{rank.position} (Score: {rank.score})");

// Get entries around user
var around = await LeaderboardManager.Instance.GetAround(5);

// List boards
var boards = await LeaderboardManager.Instance.ListBoards();

// Clear cache
LeaderboardManager.Instance.ClearCache();
```

### REST (cURL)

```bash
# Submit score
curl -X POST https://horizon.pm/api/v1/app/leaderboard/submit \
  -H "X-API-Key: YOUR_API_KEY" \
  -H "Authorization: Bearer ACCESS_TOKEN_FROM_SIGNIN" \
  -H "Content-Type: application/json" \
  -d '{"userId": "user123", "score": 12500}'

# Submit to a named board
curl -X POST https://horizon.pm/api/v1/app/leaderboards/weekly/submit \
  -H "X-API-Key: YOUR_API_KEY" \
  -H "Authorization: Bearer ACCESS_TOKEN_FROM_SIGNIN" \
  -H "Content-Type: application/json" \
  -d '{"userId": "user123", "score": 12500, "leaderboardKey": "weekly"}'

# Get top 10
curl "https://horizon.pm/api/v1/app/leaderboard/top?userId=user123&limit=10" \
  -H "X-API-Key: YOUR_API_KEY"

# Get rank
curl "https://horizon.pm/api/v1/app/leaderboard/rank?userId=user123" \
  -H "X-API-Key: YOUR_API_KEY"

# Get around
curl "https://horizon.pm/api/v1/app/leaderboard/around?userId=user123&range=5" \
  -H "X-API-Key: YOUR_API_KEY"
```

## Best Practices

- **Only submit on new high score** — The server already enforces "highest wins," but avoiding unnecessary requests saves your rate limit quota.
- **Cache leaderboard data** — Both SDKs cache by default. Use cached data for display and refresh periodically.
- **Limit query size** — Request only as many entries as you display (e.g., top 10, not top 100).

## Common Errors

| Status | Cause | Solution |
|--------|-------|----------|
| 401 | Invalid API key | Check `X-API-Key` header |
| 403 | `VALIDATED_SUBMIT_REQUIRED` | The board is validated only: use Validated Actions (`horizon://docs/validated-actions`) |
| 403 | `PLAYER_BANNED` | A moderator banned the player from this board; do not retry |
| 404 | `NO_PREVIOUS_PERIOD` | `period=previous` on a board without an ended period |
| 404 | User not found on leaderboard | User may not have submitted a score yet |
| 429 | Rate limit exceeded | Cache data and reduce API calls |
