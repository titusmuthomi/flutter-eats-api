// Seed recipes. Ratings in the feed must be non-integer: the Flutter app casts
// to double, and Dart's jsonDecode turns "4" into an int, which would throw.
// (The /feeds/list serializer nudges whole-number ratings by 0.01 for that reason;
// /recipes returns ratings unchanged.)
const img = (id) => `https://images.unsplash.com/${id}?w=800`;
const r = (name, category, rating, totalTime, ingredients, image) => ({
  name, category, rating, totalTime, ingredients, image: img(image),
});
module.exports = [
  r('Classic Chicken Noodle Soup', 'soup', 4.7, '45 min', ['chicken', 'noodles', 'carrot', 'celery'], 'photo-1547592166-23ac45744acd'),
  r('Creamy Chicken and Rice Soup', 'soup', 4.5, '1 hr', ['chicken', 'rice', 'cream', 'onion'], 'photo-1543339308-43e59d6b73a6'),
  r('Spicy Tortilla Chicken Soup', 'soup', 4.3, '35 min', ['chicken', 'tortilla', 'chili', 'lime'], 'photo-1603105037880-880cd4edfb0d'),
  r('Lemon Orzo Chicken Soup', 'soup', 4.6, '30 min', ['chicken', 'orzo', 'lemon', 'dill'], 'photo-1476718406336-bb5a9690ee2a'),
  r('Slow Cooker Chicken Tortellini Soup', 'soup', 4.2, '4 hr', ['chicken', 'tortellini', 'spinach'], 'photo-1604152135912-04a022e23696'),
  r('Thai Coconut Chicken Soup', 'soup', 4.8, '40 min', ['chicken', 'coconut milk', 'lemongrass', 'ginger'], 'photo-1455619452474-d2be8b1e70cd'),
  r('Margherita Pizza', 'dinner', 4.6, '25 min', ['dough', 'tomato', 'mozzarella', 'basil'], 'photo-1574071318508-1cdbab80d002'),
  r('Beef Tacos', 'dinner', 4.4, '30 min', ['beef', 'tortilla', 'salsa', 'cheese'], 'photo-1565299585323-38d6b0865b47'),
  r('Vegetable Stir Fry', 'dinner', 4.1, '20 min', ['broccoli', 'pepper', 'soy sauce', 'garlic'], 'photo-1512621776951-a57141f2eefd'),
  r('Spaghetti Carbonara', 'dinner', 4.7, '25 min', ['spaghetti', 'egg', 'pancetta', 'pecorino'], 'photo-1612874742237-6526221588e3'),
  r('Grilled Salmon', 'dinner', 4.5, '20 min', ['salmon', 'lemon', 'olive oil'], 'photo-1467003909585-2f8a72700288'),
  r('Mushroom Risotto', 'dinner', 4.3, '50 min', ['arborio rice', 'mushroom', 'parmesan', 'stock'], 'photo-1476124369491-e7addf5db371'),
  r('Pancakes', 'breakfast', 4.4, '20 min', ['flour', 'milk', 'egg', 'butter'], 'photo-1528207776546-365bb710ee93'),
  r('Avocado Toast', 'breakfast', 4.2, '10 min', ['bread', 'avocado', 'lemon', 'chili flakes'], 'photo-1541519227354-08fa5d50c44d'),
  r('Greek Yogurt Parfait', 'breakfast', 4.1, '5 min', ['yogurt', 'granola', 'berries', 'honey'], 'photo-1488477181946-6428a0291777'),
  r('Chocolate Chip Cookies', 'dessert', 4.9, '30 min', ['flour', 'butter', 'chocolate chips', 'sugar'], 'photo-1499636136210-6f4ee915583e'),
  r('Lemon Tart', 'dessert', 4.3, '1 hr', ['lemon', 'butter', 'sugar', 'egg'], 'photo-1519915028121-7d3463d20b13'),
  r('Berry Cheesecake', 'dessert', 4.6, '2 hr', ['cream cheese', 'berries', 'biscuit', 'sugar'], 'photo-1533134242443-d4fd215305ad'),
  r('Caesar Salad', 'salad', 4.0, '15 min', ['romaine', 'parmesan', 'croutons', 'anchovy'], 'photo-1550304943-4f24f54ddde9'),
  r('Greek Salad', 'salad', 4.4, '10 min', ['tomato', 'cucumber', 'feta', 'olives'], 'photo-1540420773420-3366772f4999'),
];
