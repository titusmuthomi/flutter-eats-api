# Flutter Eats API

A small, dependency-light (Express only) recipes API for the `flutter_eats` app.
It keeps the Yummly RapidAPI `/feeds/list` shape the app already parses, and adds a
full REST `/recipes` resource. Data is held in memory, seeded with 20 recipes from
`seed.js`, and resets on restart.

## Run

```
npm install
npm start            # http://localhost:3000 (PORT env var to change)
npm test             # node:test suite
```

Docker (optional):

```
docker build -t flutter-eats-api .
docker run -p 3000:3000 flutter-eats-api
```

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check, returns recipe count |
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

To use it from the app, replace the `Uri.https('yummly2.p.rapidapi.com', ...)` call in
`lib/models/recipe.api.dart` with `Uri.http('10.0.2.2:3000', '/feeds/list', {'q': 'chicken soup'})`
(`10.0.2.2` is the host machine from the Android emulator). The RapidAPI headers can be dropped.

### Errors

All errors are JSON: `{ "error": { "status": 400, "message": "...", "details": ["..."] } }`
(`details` only for validation errors). Statuses: 400 bad input/JSON/query, 404 unknown
recipe or route, 413 body over 100kb, 500 unexpected.

### CORS

All origins allowed; `OPTIONS` preflight returns 204.

## Project layout

- `server.js` - starts the HTTP server (reads `PORT`).
- `app.js` - Express app: routes, query parsing, CORS, error handler (`createApp(store)`).
- `store.js` - in-memory recipe store seeded from `seed.js`.
- `validate.js` - request body validation.
- `seed.js` - 20 seed recipes.
- `test/api.test.js` - integration tests (`npm test`, Node 18+; uses built-in `fetch`).

## Status and limitations

All endpoints above are implemented; there are no stubs or open TODOs. Storage is
deliberately in-memory (data resets on restart) and there is no authentication, to
keep the project dependency-light. Seed image URLs point at Unsplash and need internet
access to display.
