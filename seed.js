// Seed recipes. Ratings must be non-integer: the Flutter app casts to double,
// and Dart's jsonDecode turns "4" into an int, which would throw.
const img = (id) => `https://images.unsplash.com/${id}?w=800`;
module.exports = [
  { name: 'Classic Chicken Noodle Soup', rating: 4.7, totalTime: '45 min', image: img('photo-1547592166-23ac45744acd') },
  { name: 'Creamy Chicken and Rice Soup', rating: 4.5, totalTime: '1 hr', image: img('photo-1543339308-43e59d6b73a6') },
  { name: 'Spicy Tortilla Chicken Soup', rating: 4.3, totalTime: '35 min', image: img('photo-1603105037880-880cd4edfb0d') },
  { name: 'Lemon Orzo Chicken Soup', rating: 4.6, totalTime: '30 min', image: img('photo-1476718406336-bb5a9690ee2a') },
  { name: 'Slow Cooker Chicken Tortellini Soup', rating: 4.2, totalTime: '4 hr', image: img('photo-1604152135912-04a022e23696') },
  { name: 'Thai Coconut Chicken Soup', rating: 4.8, totalTime: '40 min', image: img('photo-1455619452474-d2be8b1e70cd') },
];
