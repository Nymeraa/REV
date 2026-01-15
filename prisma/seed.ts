import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // 1. Ingredients
  const theVert = await prisma.ingredient.create({
    data: { name: 'Thé Vert Sencha', unitCost: 0.035, stockInitial: 1000, threshold: 500 }
  })
  const menthe = await prisma.ingredient.create({
    data: { name: 'Menthe', unitCost: 0.045, stockInitial: 500, threshold: 100 }
  })
  const pomme = await prisma.ingredient.create({
    data: { name: 'Pomme', unitCost: 0.020, stockInitial: 2000, threshold: 500 }
  })
  const cannelle = await prisma.ingredient.create({
    data: { name: 'Cannelle', unitCost: 0.080, stockInitial: 200, threshold: 50 }
  })

  // 2. Sachets
  const sachet100 = await prisma.sachet.create({
    data: { format: '100', unitCost: 0.15, stockInitial: 500, threshold: 100 }
  })
  const sachet50 = await prisma.sachet.create({
    data: { format: '50', unitCost: 0.12, stockInitial: 500, threshold: 100 }
  })

  // 3. Cartons
  const cartonMoyen = await prisma.carton.create({
    data: { name: 'Moyen', unitCost: 0.50 }
  })

  // 4. Accessoires
  const bouleThe = await prisma.accessory.create({
    data: { name: 'Boule à thé', unitCost: 1.50 }
  })

  // 5. Recettes
  // Recette 1: Thé Menthe (80% Thé Vert, 20% Menthe)
  const recetteMenthe = await prisma.recipe.create({
    data: {
      name: 'Thé Menthe Tradition',
      items: {
        create: [
          { ingredientId: theVert.id, percentage: 80 },
          { ingredientId: menthe.id, percentage: 20 }
        ]
      }
    }
  })

  // Recette 2: Pomme Cannelle (90% Pomme, 10% Cannelle)
  const recettePomme = await prisma.recipe.create({
    data: {
      name: 'Douceur Pomme',
      items: {
        create: [
          { ingredientId: pomme.id, percentage: 90 },
          { ingredientId: cannelle.id, percentage: 10 }
        ]
      }
    }
  })

  // 6. Pack
  // Pack Découverte: Contient 1 recette "Thé Menthe" (en sachet 50g)
  // Méthode "Recettes"
  const packDecouverte = await prisma.pack.create({
    data: {
      name: 'Pack Découverte',
      sachetsCount: 1,
      sachetFormat: '50',
      recipes: {
        create: [
          { recipeId: recetteMenthe.id }
        ]
      }
    }
  })

  // 7. Commande Exemple (#1007)
  // 1x Recette Menthe (100g)
  // 1x Personnalisé (50g, 50% Pomme / 50% Cannelle)
  // 1x Pack Découverte
  // 1x Boule à thé
  await prisma.order.create({
    data: {
      orderRef: '#1007',
      date: new Date(),
      totalPrice: 45.00, // Payé par client
      shippingCost: 4.95, // Payé par nous
      cartonId: cartonMoyen.id,
      promoCode: 'BIENVENUE',
      promoPct: 10,
      lines: {
        create: [
          {
            type: 'RECIPE',
            recipeId: recetteMenthe.id,
            units: 1,
            formatG: '100'
          },
          {
            type: 'CUSTOM',
            units: 1,
            formatG: '50',
            customComposition: JSON.stringify([
              { ingredientId: pomme.id, percentage: 50 },
              { ingredientId: cannelle.id, percentage: 50 }
            ])
          },
          {
            type: 'PACK',
            packId: packDecouverte.id,
            units: 1
          },
          {
            type: 'ACCESSORY',
            accessoryId: bouleThe.id,
            units: 1
          }
        ]
      }
    }
  })

  console.log('Database seeded!')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
