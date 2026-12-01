# Flutter Eats API

A small, dependency-light (Express only) recipes API for the `flutter_eats` app.
It keeps the Yummly RapidAPI `/feeds/list` shape the app already parses, and adds a
full REST `/recipes` resource. Data is seeded with 20 recipes from `seed.js`, held in
memory, and optionally persisted to a JSON file.

## Run

```
npm install
npm start            # http://localhost:3000 (PORT env var to change)
npm test             # node:test suite
```

## Configuration (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 3000 | HTTP port |
| `DATA_FILE` | empty | JSON file for persistence; created from the seed if missing, rewritten atomically on every change. Empty = in-memory only |
| `RATE_LIMIT_MAX` | 100 | Requests per window per client IP; 0 disables |
| `RATE_LIMIT_WINDOW_MS` | 60000 | Rate limit window |
| `LOG_REQUESTS` | true | One access-log line per request; `false` silences |
| `BODY_LIMIT` | 100kb | Max JSON body size |

Rate-limited responses are 429 with `Retry-After`; all responses carry `X-RateLimit-*` headers.

Docker (optional):

```
docker build -t flutter-eats-api .
docker run -p 3000:3000 -v eats-data:/data flutter-eats-api   # persists to /data/recipes.json
```

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check, returns recipe count |
| GET | `/openapi.json` | OpenAPI 3.0 description of the API |
| GET | `/feeds/list` | Flutter-compatible feed (see below) |
| GET | `/recipes` | List with search, filter, sort, pagination |
| GET | `/recipes/:id` | One recipe (404 if missing) |
| POST | `/recipes` | Create (201 + `Location` header) |
| PUT | `/recipes/:id` | Replace (full validation) |
| PATCH | `/recipes/:id` | Partial update (at least one field) |
| DELETE | `/recipes/:id` | Delete (204) |

### Recipe object

```json
{
  "id": "1", "name": "Classic Chicken Noodle Soup", "category": "soup",
  "rating": 4.7, "totalTime": "45 min",
  "ingredients": ["chicken", "noodles"],
  "image": "https://...", "createdAt": "...", "updatedAt": "..."
}
```

Writable fields: `name` (required, string up to 120), `image` (required, http(s) URL),
`totalTime` (required, string like `"45 min"` / `"1 hr"`), `rating` (required, number 0-5),
`category` (optional, default `uncategorized`, stored lowercase), `ingredients`
(optional array of strings). Unknown fields are rejected.

### GET /recipes query parameters

| Param | Meaning |
|---|---|
| `q` | Case-insensitive match on name or ingredients |
| `category` | Exact category (`soup`, `dinner`, `breakfast`, `dessert`, `salad`, ...) |
| `minRating` | Minimum rating |
| `maxTime` | Maximum total time in minutes |
| `sort` | `name`, `rating`, `totalTime`, `createdAt`; prefix `-` for descending |
| `page`, `limit` | Pagination; defaults 1 and 10, limit max 100 |

Response: `{ "data": [...], "meta": { "total", "page", "limit", "pages" } }`

```
curl 'localhost:3000/recipes?q=chicken&minRating=4.5&sort=-rating&limit=3'
curl -X POST localhost:3000/recipes -H 'content-type: application/json' \
  -d '{"name":"Toast","image":"https://example.com/t.jpg","totalTime":"5 min","rating":3.5}'
```

### GET /feeds/list (Flutter compatibility)

Accepts `q` (name/ingredient search), optional `sort` and `limit`. Returns:

```json
{ "feed": [ { "content": { "details": {
  "name": "...", "images": [ { "hostedLargeUrl": "https://..." } ],
  "rating": 4.7, "totalTime": "45 min" } } } ] }
```

The app casts `rating` to `double`, and Dart decodes `4` as an int, so whole-number
ratings are emitted as e.g. `5.01` in this feed (the `/recipes` API returns them unchanged).

To use it from the `flutter_eats` app, set the `API_BASE_URL` define to this server
(no code change needed). `10.0.2.2` is the host machine from the Android emulator:

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

The app sends RapidAPI headers only when the base URL is a RapidAPI host, so none are sent here.

### Errors

All errors are JSON: `{ "error": { "status": 400, "message": "...", "details": ["..."] } }`
(`details` only for validation errors). Statuses: 400 bad input/JSON/query, 404 unknown
recipe or route, 413 body over the limit, 429 rate limited, 500 unexpected.

### CORS

All origins allowed; `OPTIONS` preflight returns 204.

## Project layout

- `server.js` - starts the HTTP server (reads `PORT`).
- `app.js` - Express app: routes, query parsing, CORS, error handler (`createApp(store, config)`).
- `config.js` - environment configuration.
- `middleware.js` - request logger and rate limiter.
- `openapi.js` - OpenAPI document.
- `store.js` - recipe store seeded from `seed.js`, with optional file persistence.
- `validate.js` - request body validation.
- `seed.js` - 20 seed recipes.
- `test/api.test.js` - integration tests (`npm test`, Node 18+; uses built-in `fetch`).

## Status and limitations

All endpoints above are implemented; there are no stubs or open TODOs. Without `DATA_FILE`, data resets on
restart. Persistence is a single JSON file, so run one instance only. There is no
authentication, and the rate limiter is per-process and keyed on client IP (behind a proxy,
set Express `trust proxy` if you need real client IPs). Seed image URLs point at Unsplash and need internet
access to display.
