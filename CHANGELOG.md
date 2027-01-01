## [1.18.2](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.18.1...v1.18.2) (2027-01-01)


### Bug Fixes

* **smtp:** say when the stored mail password has to be entered again ([262a0a0](https://github.com/ProjectMakersDE/horizOn-mcp/commit/262a0a07da54f4fab67e073c8ed16cb24f328f06))

## [1.18.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.18.0...v1.18.1) (2027-01-01)


### Bug Fixes

* **auth:** accept player email addresses up to 254 characters ([fc51a25](https://github.com/ProjectMakersDE/horizOn-mcp/commit/fc51a252aaab1869969847dc74b8c712abf21bc9))

# [1.18.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.17.0...v1.18.0) (2026-12-21)


### Features

* **leaderboards:** support a per-player maximum on continuous SUM boards ([9a9c0b0](https://github.com/ProjectMakersDE/horizOn-mcp/commit/9a9c0b0e3b00b71a7bff60c561f7a7f5e42a92e1))

# [1.17.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.16.1...v1.17.0) (2026-12-21)


### Features

* **leaderboards:** configure validated sums and protected fields and claim community rewards (TASK-1307 to TASK-1309) ([58237a7](https://github.com/ProjectMakersDE/horizOn-mcp/commit/58237a7cf17d2b6a0721fa648bcb006cc6f29233))

## [1.16.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.16.0...v1.16.1) (2026-12-14)


### Bug Fixes

* **docs:** restore the Steam friends match response and Steam achievement names from the live server 1.85.1 ([6bc5daf](https://github.com/ProjectMakersDE/horizOn-mcp/commit/6bc5daf2ad924444eb3eb7735400b260a8f76668))

# [1.16.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.15.0...v1.16.0) (2026-12-14)


### Bug Fixes

* **admin:** describe the wider reach of project-scoped account keys (TASK-1181) ([41e72f7](https://github.com/ProjectMakersDE/horizOn-mcp/commit/41e72f7f661286892de5bebf5033f33db89d300f))
* **api-reference:** refresh the App API snapshot from the hosted OpenAPI (TASK-1202) ([a809ee0](https://github.com/ProjectMakersDE/horizOn-mcp/commit/a809ee0abc36805c6e65cc02785a5cf6f5e9bd7d))
* **docs:** app OpenAPI snapshot from the live server 1.85.0 ([a2810a9](https://github.com/ProjectMakersDE/horizOn-mcp/commit/a2810a9a5d28cf92a77b6d25f61ae81de82cba9e))
* make MCP tool schemas compatible with RE2 ([08910f0](https://github.com/ProjectMakersDE/horizOn-mcp/commit/08910f0ea241817323a60fa6f95cf89731005a18))
* **steam:** call the Steam feature Steam Integration ([622d525](https://github.com/ProjectMakersDE/horizOn-mcp/commit/622d5257e8dd9f6f96ee66b7276ea0c207b8df91))
* **steam:** describe linking Steam without the old feature name ([576f32e](https://github.com/ProjectMakersDE/horizOn-mcp/commit/576f32e71865f2cc28beef9643e68fa926fce713))
* **steam:** newlyUnlocked stays a key list, Steam names come in newlyUnlockedSteamApiNames (TASK-1202) ([bc74894](https://github.com/ProjectMakersDE/horizOn-mcp/commit/bc74894be5f82ede22c19ca508cb359314a7c4a1))
* **steam:** send Steam signin language as Accept-Language, add Steam to the OpenAPI snapshot, document both link 409 shapes (TASK-1202) ([714c6ca](https://github.com/ProjectMakersDE/horizOn-mcp/commit/714c6caf22adaaf176fa735fca7da4c203739999))


### Features

* **admin:** Steam and Apple sign in config tools for Account Keys ([464d2ae](https://github.com/ProjectMakersDE/horizOn-mcp/commit/464d2ae3e91c9c2e82f95aacb75d994d9557e72a))
* **steam:** add Steam signin, link and friend match tools and steamApiName output (TASK-1202) ([de679be](https://github.com/ProjectMakersDE/horizOn-mcp/commit/de679bedb8947d6cfb4668abc50a0cc9a88b0ed8))

# [1.15.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.14.0...v1.15.0) (2026-12-01)


### Bug Fixes

* **api-reference:** add leaderboard reward endpoints and scoring periods to the App API snapshot (TASK-1168) ([e31d126](https://github.com/ProjectMakersDE/horizOn-mcp/commit/e31d12620361999fb79ad363193a1f82baf20f76))


### Features

* **leaderboard:** scoring periods and rank rewards (TASK-1168) ([3213b2f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/3213b2f99227cfc8a855827c85f44a8b5cb94e02))

# [1.14.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.13.0...v1.14.0) (2026-11-29)


### Bug Fixes

* **validated-actions:** rules set and delete allow project-scoped keys for their own project ([4da8d41](https://github.com/ProjectMakersDE/horizOn-mcp/commit/4da8d41413468e074d2eafee13346bbe143ac613))


### Features

* **leaderboard:** admin tools to list, create, get, update and delete leaderboard boards ([c9400a9](https://github.com/ProjectMakersDE/horizOn-mcp/commit/c9400a93c9a2a67ea818ac8e4ef57c3a786945d7))

# [1.13.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.12.0...v1.13.0) (2026-11-24)


### Bug Fixes

* **items:** live API snapshot with stacks, stack items refused for market and gifts (TASK-1152) ([c05b716](https://github.com/ProjectMakersDE/horizOn-mcp/commit/c05b716e27b44885ef0ae3b4464c8d0b8ced5c15))


### Features

* **items:** stack templates and stack equip/discard (TASK-1152) ([7b4a86a](https://github.com/ProjectMakersDE/horizOn-mcp/commit/7b4a86a91d7217843582b53b803be4212544ecfd))

# [1.12.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.11.1...v1.12.0) (2026-11-23)


### Features

* **auth:** link a guest account to email, Google or Apple ([132dc12](https://github.com/ProjectMakersDE/horizOn-mcp/commit/132dc12ea6c90d42c30090522aa212c4cfdf4396))

## [1.11.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.11.0...v1.11.1) (2026-11-17)


### Bug Fixes

* **admin:** resolve project keys by entity name ([2f173d4](https://github.com/ProjectMakersDE/horizOn-mcp/commit/2f173d41e48301933101378bfca8c67584b9f799))

# [1.11.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.10.0...v1.11.0) (2026-11-17)


### Bug Fixes

* complete player auth tools and session guidance ([ab48e75](https://github.com/ProjectMakersDE/horizOn-mcp/commit/ab48e75045da5b0fdaeefcd02f8095b4a34a3f80))
* **docs:** align quota metadata with server enforcement ([2597e7a](https://github.com/ProjectMakersDE/horizOn-mcp/commit/2597e7ab5170286424a3ed293d62e1fac726a240))
* **docs:** describe OpenAPI refresh and release verification ([34aa557](https://github.com/ProjectMakersDE/horizOn-mcp/commit/34aa55715eccf5ee57b82d6b0484c9d073764688))
* document current realtime socket and SDK contracts ([d849873](https://github.com/ProjectMakersDE/horizOn-mcp/commit/d8498737aa206cf8692152979a57dac07b7869a8))
* refresh plan limits and integration guidance ([239401d](https://github.com/ProjectMakersDE/horizOn-mcp/commit/239401d8f8b793305e3fd844096638112fd8d958))
* **test:** cover remote config filter tool metadata ([eb21034](https://github.com/ProjectMakersDE/horizOn-mcp/commit/eb21034cf916f5ac05c46d330263994237334ce2))


### Features

* **docs:** derive MCP API reference and quotas from hosted sources ([81ba8b4](https://github.com/ProjectMakersDE/horizOn-mcp/commit/81ba8b4ba50b7f13054834ac42954c41af0f6dad))
* **remote-config:** expose project key filtering in MCP ([13bceaf](https://github.com/ProjectMakersDE/horizOn-mcp/commit/13bceaf0b5dae3d9825fb83a4e098c45be1570ec))

# [1.10.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.9.2...v1.10.0) (2026-11-16)


### Features

* **item-gifts:** add player item gift tools and docs resource (TASK-1140) ([319128c](https://github.com/ProjectMakersDE/horizOn-mcp/commit/319128c1eed234111600e171bb0f515755bfe758))

## [1.9.2](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.9.1...v1.9.2) (2026-11-15)


### Bug Fixes

* **matches:** handle the account open match limit ([919c468](https://github.com/ProjectMakersDE/horizOn-mcp/commit/919c46802f07ea1bd7236ab4cca7a9b251913e42))

## [1.9.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.9.0...v1.9.1) (2026-10-23)


### Bug Fixes

* **docs:** include singular match administration prefix ([f6edd88](https://github.com/ProjectMakersDE/horizOn-mcp/commit/f6edd88dba7b91041887934728fe472a2b70b8c2))
* **docs:** list the complete MCP feature and tool surface ([a549987](https://github.com/ProjectMakersDE/horizOn-mcp/commit/a54998717c669ede923a425a30f9d698d5e60679))

# [1.9.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.8.1...v1.9.0) (2026-10-23)


### Bug Fixes

* align trusted inbox text with compact delivery contract ([b98bb57](https://github.com/ProjectMakersDE/horizOn-mcp/commit/b98bb57b479c620070b3e4c30d168b0f0b4b88d8))
* **mcp:** distinguish group transport and stored JSON sizes ([6f37b80](https://github.com/ProjectMakersDE/horizOn-mcp/commit/6f37b8089f26e04fb28c73416be6c287e52f3df1))
* **mcp:** honor configured feature policies and compact contracts ([54ee589](https://github.com/ProjectMakersDE/horizOn-mcp/commit/54ee5890d776d2a83f2dd26ce4faec7fbd35f0fa))
* **statistics:** expose typed MCP batches and catalog tools (TASK-1005) ([ec8730e](https://github.com/ProjectMakersDE/horizOn-mcp/commit/ec8730e132436f3f24af860eb9909616ceeb0786))
* **statistics:** honor operator limits in MCP catalogs and batches ([#21](https://github.com/ProjectMakersDE/horizOn-mcp/issues/21)) ([540fe73](https://github.com/ProjectMakersDE/horizOn-mcp/commit/540fe73c99c9cf1b65f561d890a8b3ad2fad1a09))
* **validated-actions:** document that StartRun never reads the cloud save ([381198f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/381198f59761fbabb1afa6f833322657bd785547))


### Features

* add hosted chat tools and scoped moderation ([58ccd06](https://github.com/ProjectMakersDE/horizOn-mcp/commit/58ccd0651117255f6fff1e68a892ade52ba557e4))
* expose achievement progress and durable reward delivery (TASK-1008) ([a5f05f3](https://github.com/ProjectMakersDE/horizOn-mcp/commit/a5f05f3800baf08389ade2a578649945ebab2c67))
* expose marketplace operations and protected item returns ([07acc87](https://github.com/ProjectMakersDE/horizOn-mcp/commit/07acc878ac3bcf2a13379e8906720059ba5be21e))
* expose player value tools and integration guides (TASK-1004) ([a8d335e](https://github.com/ProjectMakersDE/horizOn-mcp/commit/a8d335e1f3675586e72e674fcbc990aacdbafb85))
* expose protected inbox workflows through MCP (TASK-1006) ([34f3f6b](https://github.com/ProjectMakersDE/horizOn-mcp/commit/34f3f6bf1c75763b45fdedf61467224ef28b3977))
* **friends:** add player tools and scoped admin inspection ([0a6b835](https://github.com/ProjectMakersDE/horizOn-mcp/commit/0a6b835addc66116a82a07c4a3a8cdc87ba9993f))
* **gift-codes:** expose compact V2 original intents and exact counters ([b6d72f7](https://github.com/ProjectMakersDE/horizOn-mcp/commit/b6d72f706e35986594bef77daa3dd4edc3a5930c))
* **giftcode:** expose atomic value rewards and stable redemption ids ([56bedc3](https://github.com/ProjectMakersDE/horizOn-mcp/commit/56bedc36f1de4b3a67a4c3340c16f70741a760f3))
* **groups:** expose session-safe group tools and scoped admin inspection ([31cd5c1](https://github.com/ProjectMakersDE/horizOn-mcp/commit/31cd5c121c919129b73507926ad3cd52d352de00))
* **items:** expose bounded inventory and catalog tools ([8693213](https://github.com/ProjectMakersDE/horizOn-mcp/commit/86932134b1d99a163b94365a7ffea93ff41fbcd8))
* **matches:** expose player and scoped admin MCP tools ([224333b](https://github.com/ProjectMakersDE/horizOn-mcp/commit/224333bfc332f1c5dea50fcbfa94113d68232e1d))
* **shared-objects:** expose scoped objects and trusted notice tools ([81c0219](https://github.com/ProjectMakersDE/horizOn-mcp/commit/81c021948baff3b568dbc3a6ef5e7ed8084b2502))

## [1.8.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.8.0...v1.8.1) (2026-10-10)


### Bug Fixes

* **prompts:** state the real per-account rate limit ([2d54814](https://github.com/ProjectMakersDE/horizOn-mcp/commit/2d548145cb4070034696a4b850a2871503ff7c99))

# [1.8.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.7.0...v1.8.0) (2026-10-10)


### Features

* **cloud-save:** expose the save revision and conditional saves ([c222cce](https://github.com/ProjectMakersDE/horizOn-mcp/commit/c222cceb5d65cbe708717971983c9100854fc76c))

# [1.7.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.6.0...v1.7.0) (2026-10-02)


### Features

* **validated-actions:** start context, sus signal and package export tools ([ecb82b3](https://github.com/ProjectMakersDE/horizOn-mcp/commit/ecb82b3755c01aad00be96be4ecb0e493abaf179))

# [1.6.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.5.5...v1.6.0) (2026-10-01)


### Bug Fixes

* **admin-tools:** scope validated evidence tools to the Project API key ([25de28a](https://github.com/ProjectMakersDE/horizOn-mcp/commit/25de28a166ae8408e5a7d2197e286679d2021b62))
* **release:** enable release recovery and correct Cloud Save docs ([14ae1ee](https://github.com/ProjectMakersDE/horizOn-mcp/commit/14ae1eedb72dce099bec8cd647455c20e07219ef))
* **tools:** align sign-up and sign-in input limits with the server ([4905cca](https://github.com/ProjectMakersDE/horizOn-mcp/commit/4905ccab4a53fc8f2776eef48c1cd4d50dcb517c))
* **tools:** send the player session when redeeming a gift code ([73e6549](https://github.com/ProjectMakersDE/horizOn-mcp/commit/73e654934f598a3e653d3647b05b9c5a08732360))


### Features

* **admin-tools:** annotations and structured descriptions for all admin tools ([232573b](https://github.com/ProjectMakersDE/horizOn-mcp/commit/232573b817dae0f76f03cb8374029d6aca79b595))
* **admin-tools:** validated actions rules, usage, runs and player state tools ([049d768](https://github.com/ProjectMakersDE/horizOn-mcp/commit/049d768bbdf0ea8026261c661dd396218679c035))
* **player-profile:** add horizon_get_profile and horizon_set_profile tools ([1f5cb20](https://github.com/ProjectMakersDE/horizOn-mcp/commit/1f5cb20e49f00edcb14ee615a6eda2fb2b31d8e9))
* **prompts:** offer localization and email sending in the feature prompts ([c65e081](https://github.com/ProjectMakersDE/horizOn-mcp/commit/c65e081a2cb1db4096170111d2f5d154d6945d42))
* **tools:** describe player tools by purpose, usage, result and recovery ([636e431](https://github.com/ProjectMakersDE/horizOn-mcp/commit/636e431f6c1e58fb9b52a404006f26aebf151d94))
* **validated-actions:** add horizon_get_state and server-owned values in submit ([35dea99](https://github.com/ProjectMakersDE/horizOn-mcp/commit/35dea992370e2a5d21bcf822cafd930c1ae8a9d0))
* **validated-actions:** add horizon_start_run and horizon_submit_validated tools ([0c91ecf](https://github.com/ProjectMakersDE/horizOn-mcp/commit/0c91ecfe52c0f969c0b754f7efe4dcb8183356ec))
* **validated-actions:** add horizon_upload_evidence and admin evidence review tools ([e30bc63](https://github.com/ProjectMakersDE/horizOn-mcp/commit/e30bc63ad8666e882cab7c3de38fe1d7fe2fb65f))

## [1.5.5](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.5.4...v1.5.5) (2026-09-28)


### Bug Fixes

* **tools:** send the player session for score submit and cloud save ([b4de4f1](https://github.com/ProjectMakersDE/horizOn-mcp/commit/b4de4f168ae9ba58ff82c6728e6083bd80e3584e))

## [1.5.4](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.5.3...v1.5.4) (2026-09-28)


### Bug Fixes

* **package:** add mcpName for the official MCP registry ([25221c8](https://github.com/ProjectMakersDE/horizOn-mcp/commit/25221c84d2c067aaebb8d58abbfcb3df51ea47d1))

## [1.5.3](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.5.2...v1.5.3) (2026-09-28)


### Bug Fixes

* **resources:** correct the subsystem Blueprint node name ([99bb713](https://github.com/ProjectMakersDE/horizOn-mcp/commit/99bb713e477a82b1db55a20f4016d85c4bce31d6))
* **resources:** install the Godot SDK from the release ZIP ([4321d33](https://github.com/ProjectMakersDE/horizOn-mcp/commit/4321d33cb1f472008c2dd16f1d5373fe44d114d7))
* **resources:** list all core features in the overview ([82586ab](https://github.com/ProjectMakersDE/horizOn-mcp/commit/82586ab32868e2021fc54560e74b1c8062efbc4d))

## [1.5.2](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.5.1...v1.5.2) (2026-09-28)


### Bug Fixes

* **resources:** document the official Unreal Engine SDK ([acce193](https://github.com/ProjectMakersDE/horizOn-mcp/commit/acce1931606de62184c5e5c9f63899b7c7b47ec4))

## [1.5.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.5.0...v1.5.1) (2026-09-23)


### Bug Fixes

* forward scheduled news state through admin MCP tools ([3be7e02](https://github.com/ProjectMakersDE/horizOn-mcp/commit/3be7e02cbeb192b2b0b3496c2820c6bdb9cdcf9e))

# [1.5.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.4.0...v1.5.0) (2026-06-25)


### Features

* add multi-board leaderboard tools ([bfc178b](https://github.com/ProjectMakersDE/horizOn-mcp/commit/bfc178bcecd9fe90bd2dffe8719e23325c9694c3))
* **localization:** add localization MCP tools, docs resource and quickstarts ([14b638d](https://github.com/ProjectMakersDE/horizOn-mcp/commit/14b638dd630476c60057ae9e81b5fca9a5e2aaa1))
* **mcp:** add admin api client for account api key auth ([f6b76ca](https://github.com/ProjectMakersDE/horizOn-mcp/commit/f6b76ca33bebf71bec7f7ffab6fb40315307bc14))
* **mcp:** add admin tool for user logs (read-only) ([5e363a7](https://github.com/ProjectMakersDE/horizOn-mcp/commit/5e363a7e773801c34a0b360774ce7f69646f0e27))
* **mcp:** add admin tool utilities ([bfd3f6f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/bfd3f6f3b31892e1a3529306a50ba8520eceb1ec))
* **mcp:** add admin tools for cloud save and statistics ([b1debc4](https://github.com/ProjectMakersDE/horizOn-mcp/commit/b1debc4fb043e1053f25e75af49365d0d3692801))
* **mcp:** add admin tools for crash reporting ([428635f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/428635f25d9fd8523430c38749b536c6d3f0f88d))
* **mcp:** add admin tools for email templates (multilingual) ([fde2188](https://github.com/ProjectMakersDE/horizOn-mcp/commit/fde2188020080750598b86d90398a35b797477a4))
* **mcp:** add admin tools for gift codes ([adf067b](https://github.com/ProjectMakersDE/horizOn-mcp/commit/adf067b2fbcc1ab88a7a7cf94b7b25c16d6fe4eb))
* **mcp:** add admin tools for leaderboard and statistics ([cce7e4f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/cce7e4fee648788feacc44fa28b98f16c7bba94f))
* **mcp:** add admin tools for news management (multilingual) ([e6a31b8](https://github.com/ProjectMakersDE/horizOn-mcp/commit/e6a31b8dfe648e97161fa1df13e88799436803b9))
* **mcp:** add admin tools for project api key management ([c08d97f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/c08d97fe096b7e63da238bda6d38e058f915ab9e))
* **mcp:** add admin tools for remote config ([f299ae1](https://github.com/ProjectMakersDE/horizOn-mcp/commit/f299ae11cbe5ef045922447655c0aa3345dbb91a))
* **mcp:** add admin tools for smtp settings ([f769d52](https://github.com/ProjectMakersDE/horizOn-mcp/commit/f769d526b732dcad061718f6c612e0e811ac33e2))
* **mcp:** add admin tools for user feedback (read-only) ([2996cbb](https://github.com/ProjectMakersDE/horizOn-mcp/commit/2996cbb405d9cbc4319bf04c515587405799ecce))
* **mcp:** add admin tools for user management and statistics ([d6ef4ec](https://github.com/ProjectMakersDE/horizOn-mcp/commit/d6ef4ec12011d60aeb27d92035d7c4d95231767f))
* **mcp:** conditional admin tools registration based on account key ([4a91c1e](https://github.com/ProjectMakersDE/horizOn-mcp/commit/4a91c1eb1b9a1a81e3c70ac55845bbc7f875b3d8))

# [1.4.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.3.1...v1.4.0) (2026-05-09)


### Features

* **leaderboard:** add optional leaderboardKey to score tools ([28bbefe](https://github.com/ProjectMakersDE/horizOn-mcp/commit/28bbefe72fd9bbb1e95b126498032b2eb2a68a7a))

## [1.3.1](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.3.0...v1.3.1) (2026-04-19)


### Bug Fixes

* **mcp:** allow reserved underscore prefix in email template slug regex ([38a56a3](https://github.com/ProjectMakersDE/horizOn-mcp/commit/38a56a3dffefe5d74c04683c84a2723edc53b470))

# [1.3.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.2.0...v1.3.0) (2026-04-16)


### Features

* **mcp:** add admin api client for account api key auth ([71966c7](https://github.com/ProjectMakersDE/horizOn-mcp/commit/71966c70b6686ed9595872a95d691fa726dc2d86))
* **mcp:** add admin tool for user logs (read-only) ([5f30953](https://github.com/ProjectMakersDE/horizOn-mcp/commit/5f3095301e9f7d6a94237f7bdbc68448e2468458))
* **mcp:** add admin tool utilities ([77fcb27](https://github.com/ProjectMakersDE/horizOn-mcp/commit/77fcb2750a29784cd95a842a10edbb5395000e5f))
* **mcp:** add admin tools for cloud save and statistics ([12d76d0](https://github.com/ProjectMakersDE/horizOn-mcp/commit/12d76d0510afba6ba3b63d87b77f67d0d01cd746))
* **mcp:** add admin tools for crash reporting ([452bd4c](https://github.com/ProjectMakersDE/horizOn-mcp/commit/452bd4c24cdfcca7059a703651bd4cfc1ce5de5a))
* **mcp:** add admin tools for email templates (multilingual) ([3242e4a](https://github.com/ProjectMakersDE/horizOn-mcp/commit/3242e4affc27c72ec755ea7f198fc1a73af5ad60))
* **mcp:** add admin tools for gift codes ([5b915c9](https://github.com/ProjectMakersDE/horizOn-mcp/commit/5b915c9f37667a294c9891c1c96f51b64fba8bad))
* **mcp:** add admin tools for leaderboard and statistics ([57374df](https://github.com/ProjectMakersDE/horizOn-mcp/commit/57374df6d3e754b376caf466ecebdedecaba9db3))
* **mcp:** add admin tools for news management (multilingual) ([642cb52](https://github.com/ProjectMakersDE/horizOn-mcp/commit/642cb521629857c3a781b44f5b3dfb5d6c385744))
* **mcp:** add admin tools for project api key management ([e237040](https://github.com/ProjectMakersDE/horizOn-mcp/commit/e237040639e804dc604b104613e62a79c7966fcb))
* **mcp:** add admin tools for remote config ([8b1dfc6](https://github.com/ProjectMakersDE/horizOn-mcp/commit/8b1dfc6d17fa2ab5a0fd7eb7967b60cf9b573ca8))
* **mcp:** add admin tools for smtp settings ([503b945](https://github.com/ProjectMakersDE/horizOn-mcp/commit/503b9450258bf1ea5a980d00a8ec235a61b92efd))
* **mcp:** add admin tools for user feedback (read-only) ([36b5778](https://github.com/ProjectMakersDE/horizOn-mcp/commit/36b5778e7e0afc7e6e40884e6baadd0eddcad9de))
* **mcp:** add admin tools for user management and statistics ([9cf3ab2](https://github.com/ProjectMakersDE/horizOn-mcp/commit/9cf3ab2c71f052bd859f0f7b14173207f68fed6a))
* **mcp:** conditional admin tools registration based on account key ([576a4ac](https://github.com/ProjectMakersDE/horizOn-mcp/commit/576a4ac3b37d8f1bb4c2b6a569446ba6d1dfcc11))

# [1.2.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.1.0...v1.2.0) (2026-04-11)


### Features

* add email-sending MCP tools and documentation resource ([8eb293d](https://github.com/ProjectMakersDE/horizOn-mcp/commit/8eb293d9b3ecc8d9e2900c8b1ee3aae575540ba3))

# [1.1.0](https://github.com/ProjectMakersDE/horizOn-mcp/compare/v1.0.0...v1.1.0) (2026-02-22)


### Features

* **crash-reporting:** add crash report and session tools ([564b49f](https://github.com/ProjectMakersDE/horizOn-mcp/commit/564b49f1a2fb154a79be770937763f14aee89cfe))
* **crash-reporting:** add crash-reporting to prompt feature enums ([0bba821](https://github.com/ProjectMakersDE/horizOn-mcp/commit/0bba8215842941c67fae734c91429267e259f43f))
* **crash-reporting:** register documentation resource ([c032486](https://github.com/ProjectMakersDE/horizOn-mcp/commit/c03248670bf62859411e351dfb4343be99eb5b0c))
* **crash-reporting:** register tools in server ([477fe49](https://github.com/ProjectMakersDE/horizOn-mcp/commit/477fe492cd9f0b786b25fc00676785186c7d933f))

# 1.0.0 (2026-02-20)


### Bug Fixes

* normalize gitignore patterns with trailing slashes ([aef3168](https://github.com/ProjectMakersDE/horizOn-mcp/commit/aef3168e0b1c493b9d1ee9daff4d352c73d7d44a))


### Features

* add documentation resources (overview, features, API ref, quickstarts) ([5582df7](https://github.com/ProjectMakersDE/horizOn-mcp/commit/5582df783afbe3dfe3dbcc9dfcf6e6fbff223c32))
* add HTTP API client for horizOn App API ([eceae24](https://github.com/ProjectMakersDE/horizOn-mcp/commit/eceae24ae49b6ededb9f88bda635f522674986b6))
* add prompts (integrate-feature, setup-auth, debug-connection, explain-feature) ([73f17af](https://github.com/ProjectMakersDE/horizOn-mcp/commit/73f17af16948626a3cae63c42e7f70919971e80b))
* add semantic-release with npm publish and changelog sync ([2532d36](https://github.com/ProjectMakersDE/horizOn-mcp/commit/2532d364a7e82e7878dfd3a6c3a13ecafd2224f1))
* implement all 19 MCP tools wrapping the horizOn App API ([cecf5fb](https://github.com/ProjectMakersDE/horizOn-mcp/commit/cecf5fbe3761f53b058543b7e378ffee12ee2208))
* scaffold project with MCP server entry point ([2b20efa](https://github.com/ProjectMakersDE/horizOn-mcp/commit/2b20efada595dd2a4505d0b5181f40ed34411bdd))
