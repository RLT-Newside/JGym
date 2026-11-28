# JGym homelab sync server

A small server for your homelab. The JGym app sends it a backup whenever the server is reachable, so you get:

- **Backups**: one version per change, the newest `KEEP_BACKUPS` kept, restorable from the app.
- **Prometheus metrics** (`/metrics`): workouts in the last 7 and 30 days, streak, PRs and estimated 1RM per exercise, sets per muscle group, body weight, today's nutrition against your goals.
- **History for Grafana** (`/api/history/*`): volume and workouts per week, 1RM per exercise, body weight and nutrition, each at its real date. Prometheus can only file values under the time it scrapes them, so the history comes straight from the server via the Infinity data source.
- **A Grafana dashboard** that shows both.

It has no dependencies: Node 22.18 or newer runs the TypeScript sources directly.

## Quick start (Docker)

A ready image for amd64 and arm64 (e.g. a Raspberry Pi) is published from `main`: `ghcr.io/rlt-newside/jgym-sync:latest`. Put the settings from [`.env.example`](.env.example) into a `.env` next to this `docker-compose.yml`:

```yaml
services:
  jgym-sync:
    image: ghcr.io/rlt-newside/jgym-sync:latest
    restart: unless-stopped
    ports:
      - "8080:8080"
    env_file: .env
    volumes:
      - jgym-data:/data

volumes:
  jgym-data:
```

Or build it from this repository:

```bash
cp server/.env.example server/.env      # set JGYM_TOKEN and JGYM_READ_TOKEN (openssl rand -hex 32)
docker compose -f server/docker-compose.yml up -d --build
```

The server listens on port 8080 and keeps its data in the `jgym-data` volume (`/data`).

To try the whole setup with Prometheus and Grafana, use the stack in [`monitoring/`](monitoring/docker-compose.yml):

```bash
cd server/monitoring
printf 'JGYM_TOKEN=%s\nJGYM_READ_TOKEN=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > .env
docker compose up -d --build
```

Grafana then runs on http://localhost:3000 (admin / admin) with the **JGym** dashboard.

Without Docker: `JGYM_TOKEN=… DATA_DIR=./data node server/src/main.ts`.

## Connect the app

In JGym: **Settings → Homelab Sync**, enter the server address (e.g. `http://192.168.1.10:8080`) and the `JGYM_TOKEN`, then **Connect**. The app checks the server before it saves the settings.

The app syncs when it starts, when it comes back to the foreground (for example after you arrive home) and about two seconds after a workout is saved or the history is edited. Unchanged data is sent again at most once an hour. When the server is out of reach the app gives up after a few seconds and shows the reason in the settings; nothing else happens.

- **http or https**: plain `http://` sends your data and the token unencrypted over your network. That is fine through Tailscale (WireGuard encrypts it); on Wi-Fi prefer https through your reverse proxy. With Tailscale the app also reaches the server away from home.
- **Restore**: **Restore from server** downloads the latest backup and lets you merge it with or replace the data on the phone.
- The address and token stay on the phone. They are never part of a backup, and a backup file can never set them.

## Prometheus

Add a scrape job that uses the read token:

```yaml
scrape_configs:
  - job_name: jgym
    scrape_interval: 1m
    authorization:
      type: Bearer
      credentials: <JGYM_READ_TOKEN>      # or credentials_file: /path/to/token
    static_configs:
      - targets: ["jgym-sync:8080"]
```

| Metric | Labels | Meaning |
| --- | --- | --- |
| `jgym_sessions` | | Workouts logged |
| `jgym_sessions_recent` | `window` (7d, 30d) | Workouts in the last 7 / 30 days |
| `jgym_volume_recent_kg` | `window` | Weight × own reps of working sets |
| `jgym_sets_recent` | `window` (7d) | Working sets |
| `jgym_muscle_sets_recent` | `window`, `muscle` | Working sets per primary muscle group |
| `jgym_streak_weeks` | | Weeks in a row with a workout |
| `jgym_last_session_timestamp_seconds` | | Start of the latest workout |
| `jgym_exercise_sessions` | `exercise` | Workouts an exercise was in |
| `jgym_exercise_pr_weight_kg`, `jgym_exercise_pr_reps` | `exercise` | Heaviest working set (PR) |
| `jgym_exercise_e1rm_kg` | `exercise` | Best estimated 1RM (Epley) |
| `jgym_exercise_last_timestamp_seconds` | `exercise` | Last workout with the exercise |
| `jgym_bodyweight_kg` | | Latest body weight |
| `jgym_today_calories_kcal`, `jgym_today_protein_grams`, `jgym_today_water_ml` | | Today's intake |
| `jgym_goal_calories_kcal`, `jgym_goal_protein_grams`, `jgym_goal_water_ml` | | Daily goals |
| `jgym_last_sync_timestamp_seconds` | | When the app last sent its data |

Working sets are all sets except warmups, counting the reps you did yourself: spot reps count for nothing, as in the app. Sets in lbs are converted to kg. Days and weeks (Monday start) are UTC days, as the app stores them.

## Grafana

1. Install the [Infinity data source](https://grafana.com/grafana/plugins/yesoreyeram-infinity-datasource/) (Grafana 11.6 or newer), e.g. `GF_PLUGINS_PREINSTALL=yesoreyeram-infinity-datasource`.
2. Add an Infinity data source with the URL of the sync server, authentication **Bearer token** with the `JGYM_READ_TOKEN`, and the server URL under allowed hosts. Provisioning example: [`monitoring/grafana/provisioning/datasources/jgym.yml`](monitoring/grafana/provisioning/datasources/jgym.yml).
3. Import [`monitoring/grafana/dashboards/jgym.json`](monitoring/grafana/dashboards/jgym.json). At the top you pick the Prometheus and the Infinity data source and the exercise for the 1RM chart.

## Settings

| Variable | Default | |
| --- | --- | --- |
| `JGYM_TOKEN` | (required) | Token of the app; may read and write. At least 16 characters. |
| `JGYM_READ_TOKEN` | | Token for Prometheus and Grafana; may only read. |
| `PORT` | `8080` | |
| `DATA_DIR` | `/data` | Backups (`backups/`) and the last sync time |
| `KEEP_BACKUPS` | `30` | Versions to keep |
| `MAX_BODY_MB` | `50` | Largest backup accepted (exercise photos make backups bigger) |

## API

Every endpoint except `/health` needs `Authorization: Bearer <token>`. The read token works for everything except `PUT`.

| Request | |
| --- | --- |
| `GET /health` | Liveness, no token |
| `GET /api/status` | Version, last sync, latest backup, number of sessions and exercises |
| `PUT /api/snapshot` | Store a backup (the JSON of **Settings → Export All**) |
| `GET /api/snapshot` | Download the latest backup |
| `GET /api/backups` | List stored versions |
| `GET /api/backups/<id>` | Download one version |
| `GET /api/records` | PR table per exercise |
| `GET /api/history/sessions` · `weeks` · `exercises?exercise=<name>` · `bodyweight` · `nutrition` | History rows for Grafana |
| `GET /metrics` | Prometheus metrics |

Export and import without the app:

```bash
curl -H "Authorization: Bearer $JGYM_TOKEN" -o jgym-backup.json http://jgym-sync:8080/api/snapshot
curl -X PUT -H "Authorization: Bearer $JGYM_TOKEN" -H 'Content-Type: application/json' \
     --data-binary @jgym-backup.json http://jgym-sync:8080/api/snapshot
```

An imported file becomes the latest backup; **Restore from server** in the app then brings it onto the phone.

The server holds all your training, body weight and nutrition data: keep the tokens secret and the server inside your network or tailnet.
