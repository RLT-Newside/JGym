# Graph Report - JGym  (2026-11-28)

## Corpus Check
- 221 files · ~457,913 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1273 nodes · 2665 edges · 75 communities (71 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7366f0ac`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]

## God Nodes (most connected - your core abstractions)
1. `Exercise` - 65 edges
2. `Session` - 51 edges
3. `MediaBridgePlugin` - 19 edges
4. `Button()` - 19 edges
5. `MuscleGroup` - 18 edges
6. `SavedPlan` - 18 edges
7. `MediaBrowserBridge` - 17 edges
8. `Modal()` - 17 edges
9. `calculatePR()` - 17 edges
10. `compilerOptions` - 17 edges

## Surprising Connections (you probably didn't know these)
- `TrainingData` --references--> `Exercise`  [EXTRACTED]
  server/src/data.ts → src/types/index.ts
- `TrainingData` --references--> `Session`  [EXTRACTED]
  server/src/data.ts → src/types/index.ts
- `AppOptions` --references--> `SnapshotStore`  [EXTRACTED]
  server/src/app.ts → server/src/store.ts
- `TrainingData` --references--> `FoodEntry`  [EXTRACTED]
  server/src/data.ts → src/types/index.ts
- `TrainingData` --references--> `NutritionGoal`  [EXTRACTED]
  server/src/data.ts → src/types/index.ts

## Import Cycles
- None detected.

## Communities (75 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.31
Nodes (7): storeRemove(), ActiveSession, loadActive(), saveActive(), loadDemoHook(), useActiveSession(), saveSyncConfig()

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (54): Access, accessOf(), AppOptions, CORS, digest(), HttpError, parseSnapshot(), sameToken() (+46 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (20): PluginCall, PluginMethod, String, Context, Intent, PluginCall, PluginMethod, Intent (+12 more)

### Community 3 - "Community 3"
Cohesion: 0.22
Nodes (11): get(), estimateTDEE(), getAverageDailyIntake(), getDailyTotals(), getDaysAgo(), getEntriesByMeal(), getWeeklyAverages(), getWeightTrend() (+3 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (36): noAutofocus, noLabelWithoutControl, noStaticElementInteractions, noSvgWithoutTitle, useButtonType, useKeyWithClickEvents, noForEach, noUnusedImports (+28 more)

### Community 5 - "Community 5"
Cohesion: 0.10
Nodes (3): SavedPlanDetail(), exercises, SavedPlanDay

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (18): fetchLatest(), UpdateInfo, useUpdateCheck(), AppUpdatePlugin, getPlugin(), InstallStatus, ListenerHandle, ProgressEvent (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (20): backgroundSvg, backgroundXml, BAR, BAR_STOPS, BG_STOPS, compose(), foregroundSvg, foregroundXml (+12 more)

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (6): PRBadge(), Props, formatPR(), getExerciseFrequency(), PR, sortExercisesByFrequency()

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (21): Props, getMusclePathFill(), _getMusclePathStrokeWidth(), isPrimary(), isSecondary(), isSelected(), backMuscles, deepMuscles (+13 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (21): buildActivity(), buildDemoSeed(), buildExercises(), buildFood(), buildPlans(), buildSessions(), buildWater(), buildWeights() (+13 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (19): 10. Contact, 1. Who We Are, 2. Data We Collect, 3. Third-Party Services, 4. Data We Do NOT Collect, 5. Your Rights, 6. Data Retention, 7. Data Security (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.32
Nodes (10): FoodPhotoScan(), Props, AiFoodConfig, AiProvider, analyzeFood(), buildRequest(), endpointHost(), FoodAnalysis (+2 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (11): Context, PluginCall, String, Override, ComponentName, MediaBrowserBridge, MediaNotificationListener, List (+3 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 15 - "Community 15"
Cohesion: 0.05
Nodes (30): BodyMap(), EditFormProps, LibrarySection(), base, defaultProps, { mockLibraryEntry }, ViewContent(), ViewContentProps (+22 more)

### Community 16 - "Community 16"
Cohesion: 0.15
Nodes (20): Props, SessionCard(), baseSession, exercises, totalSets(), totalVolume(), Props, SessionTimer() (+12 more)

### Community 17 - "Community 17"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (17): dependencies, @capacitor/android, @capacitor/app, @capacitor/cli, @capacitor/core, @capacitor/filesystem, @capacitor/share, @fontsource/bebas-neue (+9 more)

### Community 19 - "Community 19"
Cohesion: 0.12
Nodes (16): devDependencies, @biomejs/biome, globals, jsdom, @testing-library/jest-dom, @testing-library/react, @testing-library/user-event, @types/node (+8 more)

### Community 20 - "Community 20"
Cohesion: 0.12
Nodes (18): GlassCard(), Props, getPlugin(), useMediaBrowser(), UseMediaBrowserResult, BrowseView(), MusicCard(), SubTab (+10 more)

### Community 21 - "Community 21"
Cohesion: 0.10
Nodes (20): createApp(), backup, call(), upload(), parseConfig(), positive(), ServerConfig, TOKEN (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.14
Nodes (16): ConfirmDialog(), Props, defaultProps, ExerciseEntryComponent(), Props, entry, exercise, MediaBar() (+8 more)

### Community 23 - "Community 23"
Cohesion: 0.19
Nodes (12): dedupe(), __dirname, downloadImage(), FE_MUSCLE_MAP, main(), OUT_BUNDLED_TS, OUT_IMG_DIR, OUT_JSON (+4 more)

### Community 24 - "Community 24"
Cohesion: 0.14
Nodes (20): CalendarGrid(), Props, Props, ExerciseCard(), Props, Props, Props, SubTab (+12 more)

### Community 25 - "Community 25"
Cohesion: 0.05
Nodes (42): BottomNav(), Props, tabs, AppDataContext, useAppData(), Dashboard(), DashboardView(), ErrorBoundary (+34 more)

### Community 26 - "Community 26"
Cohesion: 0.17
Nodes (12): scripts, android, android:open, build, check, dev, format, lint (+4 more)

### Community 27 - "Community 27"
Cohesion: 0.57
Nodes (4): clusterKey(), detectPattern(), dismissPattern(), getDismissed()

### Community 28 - "Community 28"
Cohesion: 0.15
Nodes (14): Context, Intent, Override, PendingIntent, String, Context, PendingIntent, PluginCall (+6 more)

### Community 29 - "Community 29"
Cohesion: 0.16
Nodes (20): HomelabSync, config, useHomelabSync(), call(), canonical(), checkServer(), downloadBackup(), failure() (+12 more)

### Community 30 - "Community 30"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 31 - "Community 31"
Cohesion: 0.27
Nodes (9): BLANK_SET, WARMUP_SET, SetEntry, addSet(), expandForSides(), matchSides(), Sidedness, SIDES (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.06
Nodes (31): CheckResult, handleSaveSetConfig(), formatNumber(), getRepTip(), Props, SET_TYPE_CLASS, SET_TYPE_CYCLE, SET_TYPE_LABEL (+23 more)

### Community 33 - "Community 33"
Cohesion: 0.12
Nodes (15): WIKI_EXERCISE_CATEGORIES, WIKI_EXERCISES, WIKI_PLANS, PlanDetail(), Props, migrateExercise(), MIGRATION_MAP, MUSCLE_GROUPS (+7 more)

### Community 34 - "Community 34"
Cohesion: 0.25
Nodes (7): 1. Installed Plugins (marketplaces), 2. User Skills (`~/.claude/skills/`), 3. Skills To Add, 4. Built-in Claude Code Skills (no install), 5. Project Config (`.claude/settings.json`), 6. Global Config Highlights (`~/.claude/settings.json`), Claude Tooling — Plugins, Skills & Config

### Community 35 - "Community 35"
Cohesion: 0.12
Nodes (16): ExerciseLibrary(), FilterRowProps, LibraryRowProps, Props, bench, LibraryExerciseDetail(), Props, ExercisePicker() (+8 more)

### Community 36 - "Community 36"
Cohesion: 0.32
Nodes (5): FIXED_COLORS, PRConfetti(), Props, Props, PRPopup()

### Community 37 - "Community 37"
Cohesion: 0.21
Nodes (7): AnalysisChart(), buildFrequencyData(), ChartMode, DataPoint, isoWeekKey(), Props, xLabels()

### Community 38 - "Community 38"
Cohesion: 0.25
Nodes (7): Development, Features, Installation, JGym, License, Privacy, Requirements

### Community 39 - "Community 39"
Cohesion: 0.13
Nodes (13): Props, QUICK_NAMES, Button(), Props, styles, DurationEditModal(), Props, EAT_BACK_OPTIONS (+5 more)

### Community 40 - "Community 40"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 42 - "Community 42"
Cohesion: 0.33
Nodes (5): Android Dependencies, Development Dependencies, Fonts, Runtime Dependencies, Third-Party Licenses

### Community 43 - "Community 43"
Cohesion: 0.40
Nodes (4): Git Workflow, graphify, Pre-push Checks, Pull Request Rebases

### Community 44 - "Community 44"
Cohesion: 0.17
Nodes (19): AppDataProvider(), clearDemoKeys(), demoActive, enterDemoMode(), exitDemoMode(), isDemoMode(), isDemoPremium(), session() (+11 more)

### Community 47 - "Community 47"
Cohesion: 0.50
Nodes (3): buildCommand, headers, outputDirectory

### Community 54 - "Community 54"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 57 - "Community 57"
Cohesion: 0.18
Nodes (12): buildWorkoutNotification(), chipFor(), describeSet(), isWarmup(), lastTimeFor(), sameKind(), SIDE_SUFFIX, bench (+4 more)

### Community 58 - "Community 58"
Cohesion: 0.25
Nodes (15): CalorieInsights(), Props, AppData, Props, Props, NutritionView(), Props, SubTab (+7 more)

### Community 63 - "Community 63"
Cohesion: 0.17
Nodes (9): bench, Props, renderNotification(), session, UpdateOptions, useWorkoutNotification(), WorkoutNotificationPlugin, WorkoutNotificationSession (+1 more)

### Community 64 - "Community 64"
Cohesion: 0.23
Nodes (9): ActivityEntryForm(), addWater(), DailyLog(), handleCustomWater(), nextDay(), prevDay(), FoodEntryForm(), getDateStr() (+1 more)

### Community 65 - "Community 65"
Cohesion: 0.21
Nodes (8): Connected(), HomelabSyncSection(), isPlainHttp(), Props, Setup(), config, status, normalizeServerUrl()

### Community 66 - "Community 66"
Cohesion: 0.29
Nodes (9): Props, handleBarcodeScan(), handlePortionChange(), MealType, MEAL_LABELS, lookupBarcode(), OpenFoodProduct, parseServingSize() (+1 more)

### Community 67 - "Community 67"
Cohesion: 0.35
Nodes (8): activateCode(), deactivateSupporter(), fetchCodeHashes(), isActivated(), prefetchHashes(), sha256(), mockFetch, verifyCode()

### Community 68 - "Community 68"
Cohesion: 0.21
Nodes (7): getLibraryIdForName(), NAME_ALIAS, relinkLibraryIds(), RelinkResult, resolveLibraryId(), library, handleImportPlan()

### Community 69 - "Community 69"
Cohesion: 0.24
Nodes (6): BarcodeScanner(), Props, BackHandler, handlers, useBackHandler(), Wiki()

### Community 70 - "Community 70"
Cohesion: 0.25
Nodes (3): BreadcrumbEntry, Props, MediaItem

### Community 71 - "Community 71"
Cohesion: 0.25
Nodes (7): API, Connect the app, Grafana, JGym homelab sync server, Prometheus, Quick start (Docker), Settings

### Community 72 - "Community 72"
Cohesion: 0.29
Nodes (8): DEVICE_ONLY_KEYS, STORAGE_KEYS, StorageKey, BackupSync, collectBackup(), isBackedUp(), mergeBackup(), readArray()

### Community 73 - "Community 73"
Cohesion: 0.29
Nodes (6): description, engines, node, name, private, type

### Community 74 - "Community 74"
Cohesion: 0.40
Nodes (4): MediaInfo, useMediaSession(), UseMediaSessionResult, Window

## Knowledge Gaps
- **351 isolated node(s):** `Context`, `MediaBrowserBridge`, `Override`, `$schema`, `enabled` (+346 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Exercise` connect `Community 24` to `Community 32`, `Community 1`, `Community 33`, `Community 35`, `Community 68`, `Community 5`, `Community 8`, `Community 10`, `Community 44`, `Community 57`, `Community 15`, `Community 16`, `Community 22`, `Community 25`, `Community 58`, `Community 27`, `Community 31`, `Community 63`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Why does `Session` connect `Community 24` to `Community 0`, `Community 1`, `Community 33`, `Community 37`, `Community 8`, `Community 10`, `Community 44`, `Community 57`, `Community 15`, `Community 16`, `Community 22`, `Community 25`, `Community 58`, `Community 27`, `Community 31`, `Community 29`, `Community 63`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Why does `MuscleGroup` connect `Community 9` to `Community 1`, `Community 33`, `Community 5`, `Community 10`, `Community 15`, `Community 24`, `Community 25`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **What connects `Context`, `MediaBrowserBridge`, `Override` to the rest of the system?**
  _351 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05608322026232474 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08385744234800839 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._