export const deliveryInfo = {
  etaMin: 25,
  etaMax: 35, // estimation moyenne de livraison, en minutes
};

export const dishes = [
  { id: 1, name: "Bruschetta", description: "Pain grillé, tomates, ail et basilic frais", price: 6.5, category: "Entrées", emoji: "🍞", vatRate: 10 },
  { id: 2, name: "Soupe du jour", description: "Demandez la soupe maison du jour", price: 5.0, category: "Entrées", emoji: "🍲", vatRate: 10 },
  { id: 3, name: "Crevettes à l'ail", description: "Gambas poêlées au beurre d'ail et vin blanc", price: 9.5, category: "Entrées", emoji: "🦐", vatRate: 10 },
  { id: 4, name: "Salade César", description: "Romaine, parmesan, croûtons et sauce César", price: 7.0, category: "Entrées", emoji: "🥗", vatRate: 10 },
  { id: 5, name: "Burger classique", description: "Steak de bœuf, cheddar, salade, tomate et cornichons", price: 14.0, category: "Plats", emoji: "🍔", vatRate: 10 },
  { id: 6, name: "Saumon grillé", description: "Saumon de l'Atlantique, beurre citronné et légumes de saison", price: 18.5, category: "Plats", emoji: "🐟", vatRate: 10 },
  { id: 7, name: "Pizza Margherita", description: "Sauce tomate San Marzano, mozzarella fraîche et basilic", price: 13.0, category: "Plats", emoji: "🍕", vatRate: 10 },
  { id: 8, name: "Risotto aux champignons", description: "Riz arborio, champignons des bois, vin blanc et parmesan", price: 15.0, category: "Plats", emoji: "🍚", vatRate: 10 },
  { id: 9, name: "Poulet tikka masala", description: "Poulet fondant, sauce tomate crémeuse et riz", price: 16.0, category: "Plats", emoji: "🍛", vatRate: 10 },
  { id: 10, name: "Moelleux au chocolat", description: "Cœur coulant et glace à la vanille", price: 7.5, category: "Desserts", emoji: "🍫", vatRate: 10 },
  { id: 11, name: "Crème brûlée", description: "Crème à la vanille et croûte caramélisée", price: 6.5, category: "Desserts", emoji: "🍮", vatRate: 10 },
  { id: 12, name: "Tiramisu", description: "Biscuits imbibés de café et crème au mascarpone", price: 7.0, category: "Desserts", emoji: "☕", vatRate: 10 },
];

export const restaurantName = "Roofood";

// Valeurs de démonstration du prototype, en centimes.
export const demoCharges = {
  deliveryCents: 299,
  serviceCents: 99,
  promoCents: 400,
  promoMinCents: 2500,
  tipChoicesCents: [0, 100, 200, 300],
};
