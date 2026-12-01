const express = require('express');
const recipes = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;

// Mirrors the Yummly (RapidAPI) feed shape the Flutter app parses:
// { feed: [ { content: { details: { name, images: [{hostedLargeUrl}], rating, totalTime } } } ] }
const toFeedItem = (r) => ({
  content: {
    details: {
      name: r.name,
      images: [{ hostedLargeUrl: r.image }],
      rating: r.rating,
      totalTime: r.totalTime,
    },
  },
});

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/feeds/list', (req, res) => {
  const q = (req.query.q || '').toString().toLowerCase();
  const matches = q ? recipes.filter((r) => r.name.toLowerCase().includes(q)) : recipes;
  res.json({ feed: matches.map(toFeedItem) });
});

app.listen(PORT, () => console.log(`Flutter Eats API listening on :${PORT}`));
