import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding reference data...");

  // ── Utilisateur système ───────────────────────────────────────────
  const systemUser = await prisma.user.upsert({
    where:  { email: "system@erp.local" },
    update: {},
    create: {
      email:      "system@erp.local",
      password:   "$2b$10$placeholder-hashed-password",
      firstName:  "Système",
      lastName:   "ERP",
      isActive:   true,
      systemRole: "VIEWER",
    },
  });
  console.log(`✓ Utilisateur système (id: ${systemUser.id})`);

  // ── Admin de développement ────────────────────────────────────────
  const adminPassword = await bcrypt.hash("Admin@1234", 12);
  const adminUser = await prisma.user.upsert({
    where:  { email: "admin@erp.local" },
    update: {},
    create: {
      email:              "admin@erp.local",
      password:           adminPassword,
      firstName:          "Admin",
      lastName:           "ERP",
      systemRole:         "ADMIN",
      isActive:           true,
      mustChangePassword: false,
    },
  });
  console.log(`✓ Admin dev  → admin@erp.local / Admin@1234  (id: ${adminUser.id})`);

  // ── Fournisseurs ──────────────────────────────────────────────────
  const suppliers = await Promise.all([
    prisma.supplier.upsert({ where: { code: "FOURNTECH" }, update: {}, create: { code: "FOURNTECH", name: "Tech Distribution SA", phone: "01 23 45 67 89", email: "contact@techdistr.fr", paymentTerms: 30 } }),
    prisma.supplier.upsert({ where: { code: "MODIMPORT" }, update: {}, create: { code: "MODIMPORT", name: "Mode & Import SARL",   phone: "01 98 76 54 32", email: "commande@modimport.fr", paymentTerms: 60 } }),
    prisma.supplier.upsert({ where: { code: "FOODSUPPLY" }, update: {}, create: { code: "FOODSUPPLY", name: "Food Supply Group",  phone: "02 11 22 33 44", email: "pro@foodsupply.fr", paymentTerms: 15 } }),
  ]);
  console.log(`✓ ${suppliers.length} fournisseurs`);

  // ── Unités de mesure ──────────────────────────────────────────────
  const units = await Promise.all([
    prisma.unitOfMeasure.upsert({ where: { symbol: "pce" }, update: {}, create: { name: "Pièce", symbol: "pce" } }),
    prisma.unitOfMeasure.upsert({ where: { symbol: "kg" },  update: {}, create: { name: "Kilogramme", symbol: "kg" } }),
    prisma.unitOfMeasure.upsert({ where: { symbol: "L" },   update: {}, create: { name: "Litre", symbol: "L" } }),
    prisma.unitOfMeasure.upsert({ where: { symbol: "m" },   update: {}, create: { name: "Mètre", symbol: "m" } }),
    prisma.unitOfMeasure.upsert({ where: { symbol: "ctn" }, update: {}, create: { name: "Carton", symbol: "ctn" } }),
  ]);
  console.log(`✓ ${units.length} unités`);

  // ── Catégories ────────────────────────────────────────────────────
  const categories = await Promise.all([
    prisma.category.upsert({ where: { name: "Électronique" },  update: {}, create: { name: "Électronique" } }),
    prisma.category.upsert({ where: { name: "Vêtements" },     update: {}, create: { name: "Vêtements" } }),
    prisma.category.upsert({ where: { name: "Alimentation" },  update: {}, create: { name: "Alimentation" } }),
    prisma.category.upsert({ where: { name: "Informatique" },  update: {}, create: { name: "Informatique" } }),
    prisma.category.upsert({ where: { name: "Téléphonie" },    update: {}, create: { name: "Téléphonie" } }),
  ]);
  console.log(`✓ ${categories.length} catégories`);

  // ── Marques ───────────────────────────────────────────────────────
  const brands = await Promise.all([
    prisma.brand.upsert({ where: { name: "Apple" },   update: {}, create: { name: "Apple" } }),
    prisma.brand.upsert({ where: { name: "Samsung" }, update: {}, create: { name: "Samsung" } }),
    prisma.brand.upsert({ where: { name: "Nike" },    update: {}, create: { name: "Nike" } }),
    prisma.brand.upsert({ where: { name: "Adidas" },  update: {}, create: { name: "Adidas" } }),
    prisma.brand.upsert({ where: { name: "Sony" },    update: {}, create: { name: "Sony" } }),
    prisma.brand.upsert({ where: { name: "Générique" }, update: {}, create: { name: "Générique" } }),
  ]);
  console.log(`✓ ${brands.length} marques`);

  // ── Familles ──────────────────────────────────────────────────────
  const families = await Promise.all([
    prisma.family.upsert({ where: { name: "Accessoires" },  update: {}, create: { name: "Accessoires" } }),
    prisma.family.upsert({ where: { name: "Audio" },        update: {}, create: { name: "Audio" } }),
    prisma.family.upsert({ where: { name: "Smartphones" },  update: {}, create: { name: "Smartphones" } }),
    prisma.family.upsert({ where: { name: "Ordinateurs" },  update: {}, create: { name: "Ordinateurs" } }),
    prisma.family.upsert({ where: { name: "Sport" },        update: {}, create: { name: "Sport" } }),
  ]);
  console.log(`✓ ${families.length} familles`);

  // ── Dépôts / Emplacements ─────────────────────────────────────────
  const depot = await prisma.location.upsert({
    where: { code: "DEP-CENTRAL" },
    update: {},
    create: { code: "DEP-CENTRAL", name: "Dépôt Central", type: "CENTRAL_DEPOT" },
  });
  const paris = await prisma.location.upsert({
    where: { code: "MAG-PARIS" },
    update: {},
    create: { code: "MAG-PARIS", name: "Magasin Paris", type: "STORE" },
  });
  const lyon = await prisma.location.upsert({
    where: { code: "MAG-LYON" },
    update: {},
    create: { code: "MAG-LYON", name: "Magasin Lyon", type: "STORE" },
  });
  console.log("✓ 3 emplacements");

  // ── Caisses enregistreuses ────────────────────────────────────────
  const cashRegisters = await Promise.all([
    prisma.cashRegister.upsert({
      where:  { id: "register-paris-01" },
      update: {},
      create: { id: "register-paris-01", name: "Caisse Paris 1", locationId: paris.id, isActive: true },
    }),
    prisma.cashRegister.upsert({
      where:  { id: "register-lyon-01" },
      update: {},
      create: { id: "register-lyon-01", name: "Caisse Lyon 1", locationId: lyon.id, isActive: true },
    }),
  ]);
  console.log(`✓ ${cashRegisters.length} caisses enregistreuses`);

  // ── Articles démo ─────────────────────────────────────────────────
  const iphone = await prisma.article.upsert({
    where: { code: "TEL-IP15-128" },
    update: {},
    create: {
      code:          "TEL-IP15-128",
      designation:   "iPhone 15 128Go",
      shortDesignation: "iPhone 15",
      categoryId:    categories[4].id, // Téléphonie
      brandId:       brands[0].id,     // Apple
      familyId:      families[2].id,   // Smartphones
      unitId:        units[0].id,      // Pièce
      purchasePrice: 750,
      salePrice:     999,
      taxRate:       20,
      minStock:      5,
      maxStock:      50,
    },
  });

  const galaxie = await prisma.article.upsert({
    where: { code: "TEL-SG-S24" },
    update: {},
    create: {
      code:          "TEL-SG-S24",
      designation:   "Samsung Galaxy S24",
      shortDesignation: "Galaxy S24",
      categoryId:    categories[4].id, // Téléphonie
      brandId:       brands[1].id,     // Samsung
      familyId:      families[2].id,   // Smartphones
      unitId:        units[0].id,      // Pièce
      purchasePrice: 600,
      salePrice:     849,
      taxRate:       20,
      minStock:      5,
      maxStock:      40,
    },
  });

  const casque = await prisma.article.upsert({
    where: { code: "SON-WH1000XM5" },
    update: {},
    create: {
      code:          "SON-WH1000XM5",
      designation:   "Sony WH-1000XM5 Casque Bluetooth",
      shortDesignation: "Sony XM5",
      categoryId:    categories[0].id, // Électronique
      brandId:       brands[4].id,     // Sony
      familyId:      families[1].id,   // Audio
      unitId:        units[0].id,      // Pièce
      purchasePrice: 220,
      salePrice:     349,
      taxRate:       20,
      minStock:      3,
      maxStock:      20,
    },
  });

  const nike = await prisma.article.upsert({
    where: { code: "NIK-AM270-42" },
    update: {},
    create: {
      code:          "NIK-AM270-42",
      designation:   "Nike Air Max 270 T42",
      shortDesignation: "Air Max 270",
      categoryId:    categories[1].id, // Vêtements
      brandId:       brands[2].id,     // Nike
      familyId:      families[4].id,   // Sport
      unitId:        units[0].id,      // Pièce
      purchasePrice: 60,
      salePrice:     129,
      taxRate:       20,
      minStock:      2,
      maxStock:      30,
    },
  });
  console.log("✓ 4 articles démo");

  // ── Stocks initiaux ───────────────────────────────────────────────
  const stockEntries = [
    // Dépôt Central
    { articleId: iphone.id,  locationId: depot.id, physical: 30, available: 28, reserved: 2 },
    { articleId: galaxie.id, locationId: depot.id, physical: 25, available: 25, reserved: 0 },
    { articleId: casque.id,  locationId: depot.id, physical: 12, available: 10, reserved: 2 },
    { articleId: nike.id,    locationId: depot.id, physical: 18, available: 18, reserved: 0 },
    // Magasin Paris
    { articleId: iphone.id,  locationId: paris.id, physical: 8,  available: 8,  reserved: 0 },
    { articleId: galaxie.id, locationId: paris.id, physical: 6,  available: 5,  reserved: 1 },
    { articleId: casque.id,  locationId: paris.id, physical: 2,  available: 2,  reserved: 0 }, // stock bas !
    { articleId: nike.id,    locationId: paris.id, physical: 5,  available: 5,  reserved: 0 },
    // Magasin Lyon
    { articleId: iphone.id,  locationId: lyon.id,  physical: 4,  available: 4,  reserved: 0 },
    { articleId: galaxie.id, locationId: lyon.id,  physical: 0,  available: 0,  reserved: 0 }, // rupture !
    { articleId: casque.id,  locationId: lyon.id,  physical: 5,  available: 5,  reserved: 0 },
    { articleId: nike.id,    locationId: lyon.id,  physical: 3,  available: 3,  reserved: 0 },
  ];

  for (const s of stockEntries) {
    const existing = await prisma.stock.findFirst({
      where: { articleId: s.articleId, locationId: s.locationId, variantId: null },
    });
    if (existing) {
      await prisma.stock.update({
        where: { id: existing.id },
        data:  { physical: s.physical, available: s.available, reserved: s.reserved },
      });
    } else {
      await prisma.stock.create({
        data: { articleId: s.articleId, locationId: s.locationId, physical: s.physical, available: s.available, reserved: s.reserved, inTransit: 0 },
      });
    }
  }
  console.log(`✓ ${stockEntries.length} entrées de stock`);

  console.log("\nSeed terminé !");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
