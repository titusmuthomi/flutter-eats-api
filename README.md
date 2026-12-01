# Flutter Eats API

Small Express API serving recipes in the shape the `flutter_eats` app expects
(a drop-in for the Yummly RapidAPI `/feeds/list` endpoint).

## Run

```
npm install
npm start          # http://localhost:3000 (set PORT to change)
```

## Endpoints

- `GET /feeds/list?q=<text>` - recipes whose name contains `q` (all if omitted).
- `GET /health` - liveness check.

Response:

```json
{ "feed": [ { "content": { "details": {
  "name": "Classic Chicken Noodle Soup",
  "images": [ { "hostedLargeUrl": "https://..." } ],
  "rating": 4.7,
  "totalTime": "45 min"
} } } ] }
```

Note: `rating` must be a non-integer number, because the app casts it to `double`.

Seed data lives in `seed.js`. To use it from the app, point `Uri.https(...)` in
`lib/models/recipe.api.dart` at this server (use `Uri.http('10.0.2.2:3000', '/feeds/list', ...)`
from the Android emulator).
