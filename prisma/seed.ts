import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database for Multi-Tenant Cafe SaaS...');

  // Clear existing records to ensure clean idempotent seed
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.otpVerification.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.staffUser.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.category.deleteMany();
  await prisma.cafe.deleteMany();

  const defaultPasswordHash = await bcrypt.hash('CafePassword@123', 10);

  // 1. Cafe: Brew Bros (Warm Artisan Aesthetic)
  const brewBros = await prisma.cafe.create({
    data: {
      slug: 'brew-bros',
      name: 'Brew Bros Artisan Roastery',
      tagline: 'Handcrafted Coffee & Freshly Baked Organic Treats',
      primaryColor: '#b45309', // Warm amber / rich coffee tone
      bgColor: '#fffbeb',     // Soft creamy warm ivory
      textColor: '#451a03',   // Deep espresso dark brown
      fontFamily: 'Outfit, sans-serif',
      borderRadius: '1.25rem',
      totalTables: 15,
      taxRatePercent: 5.0,
    },
  });

  await prisma.staffUser.create({
    data: {
      cafeId: brewBros.id,
      email: 'brew.owner@cafesaas.dev',
      passwordHash: defaultPasswordHash,
      name: 'Aarav Sharma (Owner)',
      role: 'OWNER',
    },
  });

  const brewCatCoffee = await prisma.category.create({
    data: {
      cafeId: brewBros.id,
      name: 'Specialty Coffee',
      sortOrder: 1,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        cafeId: brewBros.id,
        categoryId: brewCatCoffee.id,
        name: 'Flat White Reserve',
        description: 'Double ristretto with silky micro-foam crafted from single-origin Chikmagalur beans.',
        priceInPaise: 24000,
        isVeg: true,
        isAvailable: true,
        badge: 'Bestseller',
      },
      {
        cafeId: brewBros.id,
        categoryId: brewCatCoffee.id,
        name: 'Iced Spanish Latte',
        description: 'Rich espresso poured over condensed milk and cold textured whole milk.',
        priceInPaise: 28000,
        isVeg: true,
        isAvailable: true,
        badge: 'Staff Pick',
      },
      {
        cafeId: brewBros.id,
        categoryId: brewCatCoffee.id,
        name: 'Pour-Over V60',
        description: 'Delicate floral and citrus notes extracted through Japanese paper filter.',
        priceInPaise: 26000,
        isVeg: true,
        isAvailable: true,
      },
    ],
  });

  const brewCatBakery = await prisma.category.create({
    data: {
      cafeId: brewBros.id,
      name: 'Artisan Bakery & Toast',
      sortOrder: 2,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        cafeId: brewBros.id,
        categoryId: brewCatBakery.id,
        name: 'Sourdough Avocado Toast',
        description: 'Toasted rustic sourdough topped with smashed Hass avocado, feta, and chilli flakes.',
        priceInPaise: 35000,
        isVeg: true,
        isAvailable: true,
        badge: "Chef's Special",
      },
      {
        cafeId: brewBros.id,
        categoryId: brewCatBakery.id,
        name: 'Almond Croissant',
        description: 'Twice-baked butter croissant loaded with rich frangipane almond cream.',
        priceInPaise: 22000,
        isVeg: true,
        isAvailable: true,
      },
      {
        cafeId: brewBros.id,
        categoryId: brewCatBakery.id,
        name: 'Truffle Mushroom Melt',
        description: 'Sauteed wild mushrooms, aged cheddar, and white truffle oil on grilled brioche.',
        priceInPaise: 38000,
        isVeg: true,
        isAvailable: true,
      },
    ],
  });

  const brewCatDesserts = await prisma.category.create({
    data: {
      cafeId: brewBros.id,
      name: 'Desserts & Sweets',
      sortOrder: 3,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        cafeId: brewBros.id,
        categoryId: brewCatDesserts.id,
        name: 'Burnt Basque Cheesecake',
        description: 'Caramelized crust with a molten, ultra-creamy center.',
        priceInPaise: 29000,
        isVeg: true,
        isAvailable: true,
        badge: 'Trending',
      },
      {
        cafeId: brewBros.id,
        categoryId: brewCatDesserts.id,
        name: 'Warm Tiramisu Jar',
        description: 'Savoiardi soaked in house espresso layered with mascarpone cream.',
        priceInPaise: 31000,
        isVeg: true,
        isAvailable: true,
      },
    ],
  });

  // 2. Cafe: Neon Nights (Futuristic Cyber Midnight Diner)
  const neonNights = await prisma.cafe.create({
    data: {
      slug: 'neon-nights',
      name: 'Neon Nights Cyber Diner',
      tagline: 'Futuristic Midnight Bites & Luminescent Brews',
      primaryColor: '#06b6d4', // Vibrant electric cyan
      bgColor: '#090d16',     // Deep midnight dark obsidian
      textColor: '#f8fafc',   // High-contrast clean white
      fontFamily: 'Space Grotesk, sans-serif',
      borderRadius: '0.5rem',
      totalTables: 25,
      taxRatePercent: 5.0,
    },
  });

  await prisma.staffUser.create({
    data: {
      cafeId: neonNights.id,
      email: 'neon.owner@cafesaas.dev',
      passwordHash: defaultPasswordHash,
      name: 'Kavya Verma (Owner)',
      role: 'OWNER',
    },
  });

  const neonCatBurgers = await prisma.category.create({
    data: {
      cafeId: neonNights.id,
      name: 'Cyber Burgers',
      sortOrder: 1,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        cafeId: neonNights.id,
        categoryId: neonCatBurgers.id,
        name: 'Neon Glitch Smash Burger',
        description: 'Crisp-edged double smashed patty, melted provolone, and smoky neon sauce in charcoal bun.',
        priceInPaise: 39000,
        isVeg: false,
        isAvailable: true,
        badge: 'Signature',
      },
      {
        cafeId: neonNights.id,
        categoryId: neonCatBurgers.id,
        name: 'Matrix Truffle Veggie Burger',
        description: 'Crispy quinoa and black bean patty with spicy jalapeño relish and vegan garlic aioli.',
        priceInPaise: 34000,
        isVeg: true,
        isAvailable: true,
        badge: 'Top Rated',
      },
    ],
  });

  const neonCatBites = await prisma.category.create({
    data: {
      cafeId: neonNights.id,
      name: 'Glow Bites & Fries',
      sortOrder: 2,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        cafeId: neonNights.id,
        categoryId: neonCatBites.id,
        name: 'Cyberpunk Loaded Waffle Fries',
        description: 'Criss-cross fries drenched in liquid queso, crispy onions, and sriracha drizzle.',
        priceInPaise: 27000,
        isVeg: true,
        isAvailable: true,
      },
      {
        cafeId: neonNights.id,
        categoryId: neonCatBites.id,
        name: 'Peri Peri Popcorn Chicken',
        description: 'Bite-sized crunchy chicken nuggets tossed in explosive spicy peri peri seasoning.',
        priceInPaise: 31000,
        isVeg: false,
        isAvailable: true,
      },
    ],
  });

  const neonCatDrinks = await prisma.category.create({
    data: {
      cafeId: neonNights.id,
      name: 'Luminescent Mocktails',
      sortOrder: 3,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        cafeId: neonNights.id,
        categoryId: neonCatDrinks.id,
        name: 'Electric Blue Lagoon',
        description: 'Citrus sparkling soda with curacao essence and bursting blue boba pearls.',
        priceInPaise: 22000,
        isVeg: true,
        isAvailable: true,
        badge: 'Glow In Dark',
      },
      {
        cafeId: neonNights.id,
        categoryId: neonCatDrinks.id,
        name: 'Cyberberry Nitro Cold Brew',
        description: 'Nitrogen-infused cold brew cascading over raspberry velvet foam.',
        priceInPaise: 26000,
        isVeg: true,
        isAvailable: true,
      },
    ],
  });

  console.log('✅ Seed completed successfully!');
  console.log('\n--- DEMO CREDENTIALS ---');
  console.log('1. Brew Bros (http://localhost:3000/c/brew-bros)');
  console.log('   Staff Login : brew.owner@cafesaas.dev / CafePassword@123');
  console.log('2. Neon Nights (http://localhost:3000/c/neon-nights)');
  console.log('   Staff Login : neon.owner@cafesaas.dev / CafePassword@123');
  console.log('------------------------\n');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
