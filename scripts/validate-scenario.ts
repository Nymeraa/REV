
import { PrismaClient } from '@prisma/client'
import {
  computeLineConsumption,
  computeLineCogs,
  computeOrderProfit,
  DEFAULT_CONFIG
} from '../lib/logic'

const prisma = new PrismaClient()

async function validateScenario() {
  console.log('--- DÉBUT SCÉNARIO DE VALIDATION ---')

  // 1. Récupérer les données de base (issues du Seed)
  const recipes = await prisma.recipe.findMany({ include: { items: true } })
  const packs = await prisma.pack.findMany({ include: { ingredients: true, recipes: true } })
  const ingredients = await prisma.ingredient.findMany()
  const sachets = await prisma.sachet.findMany()
  const cartons = await prisma.carton.findMany()
  const accessories = await prisma.accessory.findMany()

  const recipesMap = Object.fromEntries(recipes.map(r => [r.id, r]))
  const packsMap = Object.fromEntries(packs.map(p => [p.id, p]))
  const ingMap = Object.fromEntries(ingredients.map(i => [i.id, i]))
  const sachetsMap = Object.fromEntries(sachets.map(s => [s.format, s]))
  const cartonsMap = Object.fromEntries(cartons.map(c => [c.id, c]))
  const accMap = Object.fromEntries(accessories.map(a => [a.id, a]))

  // ID Helper
  const recipeMenthe = recipes.find(r => r.name.includes('Menthe'))
  const packDecouverte = packs.find(p => p.name.includes('Pack'))
  const accBoule = accessories.find(a => a.name.includes('Boule'))
  const ingPomme = ingredients.find(i => i.name === 'Pomme')
  const ingCannelle = ingredients.find(i => i.name === 'Cannelle')
  const cartonMoyen = cartons.find(c => c.name === 'Moyen')

  if (!recipeMenthe || !packDecouverte || !accBoule || !ingPomme || !ingCannelle || !cartonMoyen) {
    console.error('ERREUR: Données manquantes (seed incomplet ?)')
    return
  }

  // 2. Définir la commande complexe
  // 1 recette (format 25g) + 1 personnalisé (format 50g avec 3 ingrédients) + 1 pack
  // + 1 accessoire (ajouté pour le fun)
  const orderInput = {
    totalPrice: 100.0,
    shippingCost: 8.5,
    cartonId: cartonMoyen.id,
    lines: [
      {
        type: 'RECIPE',
        recipeId: recipeMenthe.id,
        units: 1,
        formatG: '25' // Petit format
      },
      {
        type: 'CUSTOM',
        units: 1,
        formatG: '50',
        customComposition: JSON.stringify([
          { ingredientId: ingPomme.id, percentage: 60 }, // 30g
          { ingredientId: ingCannelle.id, percentage: 30 }, // 15g
          { ingredientId: ingredients.find(i => i.name === 'Menthe')?.id, percentage: 10 } // 5g
        ])
      },
      {
        type: 'PACK',
        packId: packDecouverte.id,
        units: 1
      }
    ]
  }

  console.log('COMMANDE CRÉÉE :')
  console.log(JSON.stringify(orderInput, null, 2))

  // 3. Simuler Calculs
  let totalCogs = 0

  console.log('\n--- DÉTAIL LIGNES & COGS ---')

  for (const line of orderInput.lines) {
    // A. Consommation & Perte
    const consumption = computeLineConsumption(line, recipesMap as any, packsMap as any, DEFAULT_CONFIG)

    console.log(`\nLigne Type: ${line.type}`)
    consumption.forEach(c => {
      const ingName = ingMap[c.ingredientId]?.name
      console.log(`  - Ing: ${ingName} | Conso: ${c.amountG.toFixed(3)}g (dont perte ${c.lossG}g)`)

      // Vérification Perte
      // Règle: 0.25g par ingrédient par unité
      // Pour Recipe: 1 unit * 0.25 = 0.25 ok
      // Pour Custom: 1 unit * 0.25 = 0.25 ok
      if (c.lossG !== 0.25 * line.units) {
        console.warn(`    WARNING: Perte attendue ${0.25*line.units}, reçue ${c.lossG}`)
      }
    })

    // B. COGS
    const cogs = computeLineCogs(line, consumption, ingMap as any, sachetsMap as any, accMap as any, packsMap as any)
    console.log(`  => COGS Ligne: ${cogs.toFixed(4)} €`)

    // Vérif Sachet inclus
    let sachetCost = 0
    if (line.formatG && sachetsMap[line.formatG]) {
        sachetCost = sachetsMap[line.formatG].unitCost
        console.log(`     (Dont Sachet ${line.formatG}g : ${sachetCost} €)`)
    }

    totalCogs += cogs
  }

  console.log(`\nTOTAL COGS LINES: ${totalCogs.toFixed(4)} €`)

  // 4. Calcul Profit Net
  const profitResult = computeOrderProfit(
    {
        totalPrice: orderInput.totalPrice,
        shippingCost: orderInput.shippingCost,
        cartonId: orderInput.cartonId
    },
    totalCogs,
    cartonsMap as any,
    DEFAULT_CONFIG
  )

  console.log('\n--- RÉSULTAT FINANCIER ---')
  console.log(`Revenu Total (TTC) : ${profitResult.totalRevenue.toFixed(2)} €`)
  console.log(`- URSSAF (${DEFAULT_CONFIG.urssafPct}%) : ${profitResult.fees.urssaf.toFixed(2)} €`)
  console.log(`- Shopify (1.5% + 0.25) : ${profitResult.fees.shopify.toFixed(2)} €`)
  console.log(`- Shipping (Reel) : ${profitResult.fees.shipping.toFixed(2)} €`)
  console.log(`- Carton : ${profitResult.fees.carton.toFixed(2)} €`)
  console.log(`- Extra : ${profitResult.fees.extra.toFixed(2)} €`)
  console.log(`- COGS (Produits) : ${profitResult.totalCogs.toFixed(2)} €`)
  console.log('--------------------------------')
  console.log(`PROFIT NET : ${profitResult.netProfit.toFixed(2)} €`)

  if (profitResult.netProfit > 0) {
      console.log('\n[SUCCÈS] Le calcul semble cohérent et positif.')
  } else {
      console.log('\n[INFO] Profit négatif ou nul (normal si coûts élevés).')
  }

  // 5. Enregistrer en base (Optionnel pour ce script de valid, mais on teste l'API logic)
  // On le fait via un appel direct Prisma pour valider que ça rentre
  const order = await prisma.order.create({
      data: {
        orderRef: '#VALID-SCENARIO',
        date: new Date(),
        totalPrice: orderInput.totalPrice,
        shippingCost: orderInput.shippingCost,
        cartonId: orderInput.cartonId,
        promoCode: '20',
        totalCogs: totalCogs,
        netProfit: profitResult.netProfit,
        urssafFee: profitResult.fees.urssaf,
        shopifyFee: profitResult.fees.shopify,
        extraFee: profitResult.fees.extra,
        lines: {
            create: orderInput.lines.map((l: any) => ({
                type: l.type,
                recipeId: l.recipeId,
                packId: l.packId,
                units: l.units,
                formatG: l.formatG,
                customComposition: l.customComposition,
                costPrice: 0 // Simplifié ici, normalement calculé par boucle ci-dessus mais on a déjà validé
            }))
        }
      }
  })
  console.log(`\nCommande sauvegardée en DB avec ID: ${order.id}`)
}

validateScenario()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
