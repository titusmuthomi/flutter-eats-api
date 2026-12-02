const FIELDS = ['name', 'category', 'rating', 'totalTime', 'ingredients', 'image'];

// Returns { errors: [...], value: {...} }. When partial, only present fields are checked.
function validateRecipe(body, { partial = false } = {}) {
  const errors = [];
  const value = {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['body must be a JSON object'], value };
  }
  const has = (k) => body[k] !== undefined;
  const req = (k) => { if (!partial && !has(k)) errors.push(`${k} is required`); return has(k); };

  if (req('name')) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 120) errors.push('name must be a non-empty string (max 120 chars)');
    else value.name = body.name.trim();
  }
  if (req('image')) {
    if (typeof body.image !== 'string' || !/^https?:\/\/\S+$/.test(body.image)) errors.push('image must be an http(s) URL');
    else value.image = body.image;
  }
  if (req('totalTime')) {
    if (typeof body.totalTime !== 'string' || !body.totalTime.trim()) errors.push('totalTime must be a non-empty string, e.g. "45 min"');
    else value.totalTime = body.totalTime.trim();
  }
  if (req('rating')) {
    if (typeof body.rating !== 'number' || !Number.isFinite(body.rating) || body.rating < 0 || body.rating > 5) errors.push('rating must be a number between 0 and 5');
    else value.rating = body.rating;
  }
  if (has('category')) {
    if (typeof body.category !== 'string' || !body.category.trim()) errors.push('category must be a non-empty string');
    else value.category = body.category.trim().toLowerCase();
  } else if (!partial) value.category = 'uncategorized';
  if (has('ingredients')) {
    if (!Array.isArray(body.ingredients) || body.ingredients.some((i) => typeof i !== 'string' || !i.trim())) errors.push('ingredients must be an array of non-empty strings');
    else value.ingredients = body.ingredients.map((i) => i.trim());
  } else if (!partial) value.ingredients = [];

  const unknown = Object.keys(body).filter((k) => !FIELDS.includes(k));
  if (unknown.length) errors.push(`unknown fields: ${unknown.join(', ')}`);
  if (partial && Object.keys(value).length === 0 && errors.length === 0) errors.push('no updatable fields supplied');
  return { errors, value };
}
module.exports = { validateRecipe };
