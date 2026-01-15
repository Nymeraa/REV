// Types correspondant au schema Prisma (simplifiés pour la logique)
// Note: Dans une vraie app, on utiliserait les types générés par Prisma.
// Ici on définit des interfaces pour découpler la logique de la DB pour les tests.

export interface Ingredient {
  id: string
  unitCost: number // €/g
  stockInitial: number
  stockCurrent: number
}

export interface Sachet {
  id: string
  format: string
  unitCost: number
}

export interface Carton {
  id: string
  unitCost: number
}

export interface Accessory {
  id: string
  unitCost: number
}

export interface RecipeItem {
  ingredientId: string
  percentage: number // 0-100
}

export interface Recipe {
  id: string
  items: RecipeItem[]
}

export interface PackRecipe {
  recipeId: string
}

export interface PackItem {
  ingredientId: string
  quantityG: number
}

export interface Pack {
  id: string
  sachetFormat: string
  sachetsCount: number
  recipes: PackRecipe[]
  ingredients: PackItem[]
}

// Configuration
export interface Config {
  lossPerIngredientPerUnit: number // 0.25g
  urssafPct: number // 12.3
  shopifyPct: number // 1.5
  shopifyFixed: number // 0.25
  extraFixed: number // 0.05
}

export const DEFAULT_CONFIG: Config = {
  lossPerIngredientPerUnit: 0.25,
  urssafPct: 12.3,
  shopifyPct: 1.5,
  shopifyFixed: 0.25,
  extraFixed: 0.05
}

// -----------------------------------------------------------------------------
// 1. CALCUL DE LA CONSOMMATION (Grammes)
// -----------------------------------------------------------------------------

export interface ConsumptionResult {
  ingredientId: string
  amountG: number // Consommation réelle incluant perte
  lossG: number   // La part de perte
}

export function computeLineConsumption(
  line: {
    type: string
    units: number
    formatG?: string
    customComposition?: string
    recipeId?: string
    packId?: string
  },
  recipes: Record<string, Recipe>,
  packs: Record<string, Pack>,
  config: Config = DEFAULT_CONFIG
): ConsumptionResult[] {
  const results: Record<string, ConsumptionResult> = {}

  const addConsumption = (ingId: string, amount: number, loss: number) => {
    if (!results[ingId]) {
      results[ingId] = { ingredientId: ingId, amountG: 0, lossG: 0 }
    }
    results[ingId].amountG += amount
    results[ingId].lossG += loss
  }

  // RECETTE STANDARD
  if (line.type === 'RECIPE' && line.recipeId && line.formatG) {
    const recipe = recipes[line.recipeId]
    if (!recipe) return [] // Should throw or warn

    const weight = parseFloat(line.formatG)
    const totalWeight = weight * line.units
    const lossPerIng = config.lossPerIngredientPerUnit * line.units

    recipe.items.forEach(item => {
      const ingWeight = totalWeight * (item.percentage / 100)
      addConsumption(item.ingredientId, ingWeight + lossPerIng, lossPerIng)
    })
  }

  // PERSONNALISÉ
  else if (line.type === 'CUSTOM' && line.customComposition && line.formatG) {
    let composition: { ingredientId: string; percentage: number }[] = []
    try {
      composition = JSON.parse(line.customComposition)
    } catch (e) {
      return []
    }

    const weight = parseFloat(line.formatG)
    const totalWeight = weight * line.units
    const lossPerIng = config.lossPerIngredientPerUnit * line.units

    composition.forEach(item => {
      const ingWeight = totalWeight * (item.percentage / 100)
      addConsumption(item.ingredientId, ingWeight + lossPerIng, lossPerIng)
    })
  }

  // PACK
  else if (line.type === 'PACK' && line.packId) {
    const pack = packs[line.packId]
    if (!pack) return []

    // Méthode Ingrédients directs
    if (pack.ingredients && pack.ingredients.length > 0) {
      const lossPerIng = config.lossPerIngredientPerUnit * line.units
      pack.ingredients.forEach(item => {
        const ingWeight = item.quantityG * line.units
        addConsumption(item.ingredientId, ingWeight + lossPerIng, lossPerIng)
      })
    }
    // Méthode Recettes (Fallback si pas d'ingrédients directs)
    else if (pack.recipes && pack.recipes.length > 0) {
      // Pour chaque recette dans le pack, on suppose qu'elle utilise un sachet "standard" du pack
      // Mais attention: la structure PackRecipe ne stocke pas le format ni la qté/poids.
      // Hypothèse MVP: Un pack recette contient 1 unité de chaque recette, au format "sachetFormat" du pack ?
      // OU BIEN: Le pack est juste une collection de sachets.
      // La spec dit: "Fallback : pack composé de recettes (pack_recipes + composition recette)"
      // Et "sachets consommés par pack via pack meta (format sachet + nb sachets/pack)"

      // Interprétation: Un Pack contient 'sachetsCount' sachets de format 'sachetFormat'.
      // Si on a plusieurs recettes, comment répartir ?
      // Hypothèse simplificatrice: Si PackRecipe a N recettes, le pack contient 1 sachet de chaque recette.
      // Donc le poids total par recette est déterminé par 'sachetFormat'.

      const formatG = parseFloat(pack.sachetFormat || '0')
      if (formatG > 0) {
        pack.recipes.forEach(pr => {
          const recipe = recipes[pr.recipeId]
          if (recipe) {
             // Consommation pour 1 unité de ce pack
             // Mais un pack peut avoir X unités vendues
             const totalUnitsOfRecipe = line.units // 1 pack vendue = 1 de cette recette
             // Loss est appliquée à chaque ingrédient de chaque recette incluse
             const lossPerIng = config.lossPerIngredientPerUnit * totalUnitsOfRecipe
             const totalWeight = formatG * totalUnitsOfRecipe

             recipe.items.forEach(item => {
                const ingWeight = totalWeight * (item.percentage / 100)
                addConsumption(item.ingredientId, ingWeight + lossPerIng, lossPerIng)
             })
          }
        })
      }
    }
  }

  return Object.values(results)
}

// -----------------------------------------------------------------------------
// 2. CALCUL COGS (Coût des marchandises vendues)
// -----------------------------------------------------------------------------

export function computeLineCogs(
  line: {
    type: string
    units: number
    formatG?: string
    customComposition?: string
    recipeId?: string
    packId?: string
    accessoryId?: string
  },
  consumption: ConsumptionResult[], // Résultat de computeLineConsumption
  ingredients: Record<string, Ingredient>,
  sachets: Record<string, Sachet>, // Clé par format "25", "50"...
  accessories: Record<string, Accessory>,
  packs: Record<string, Pack>
): number {
  let cogs = 0

  // 1. Coût matière (Ingrédients + Perte incluse dans la consommation)
  consumption.forEach(c => {
    const ing = ingredients[c.ingredientId]
    if (ing) {
      cogs += c.amountG * ing.unitCost
    }
  })

  // 2. Coût contenant (Sachet)
  // RECETTE / CUSTOM
  if ((line.type === 'RECIPE' || line.type === 'CUSTOM') && line.formatG) {
    const sachet = sachets[line.formatG]
    if (sachet) {
      cogs += sachet.unitCost * line.units
    }
  }
  // PACK
  else if (line.type === 'PACK' && line.packId) {
    const pack = packs[line.packId]
    if (pack && pack.sachetFormat) {
       const sachet = sachets[pack.sachetFormat]
       if (sachet) {
         cogs += sachet.unitCost * pack.sachetsCount * line.units
       }
    }
  }
  // ACCESSOIRE
  else if (line.type === 'ACCESSORY' && line.accessoryId) {
    const acc = accessories[line.accessoryId]
    if (acc) {
      cogs += acc.unitCost * line.units
    }
  }

  return cogs
}

// -----------------------------------------------------------------------------
// 3. CALCUL PROFIT COMMANDE
// -----------------------------------------------------------------------------

export interface OrderProfitResult {
  totalRevenue: number
  totalCogs: number
  fees: {
    urssaf: number
    shopify: number
    shipping: number
    carton: number
    extra: number
  }
  netProfit: number
}

export function computeOrderProfit(
  order: {
    totalPrice: number
    shippingCost: number
    cartonId?: string | null
    promoPct?: number | null // Informatif seulement
  },
  linesCogs: number, // Somme des COGS de toutes les lignes
  cartons: Record<string, Carton>,
  config: Config = DEFAULT_CONFIG
): OrderProfitResult {

  const urssaf = order.totalPrice * (config.urssafPct / 100)
  const shopify = (order.totalPrice * (config.shopifyPct / 100)) + config.shopifyFixed

  let cartonCost = 0
  if (order.cartonId && cartons[order.cartonId]) {
    cartonCost = cartons[order.cartonId].unitCost
  }

  const totalCosts = linesCogs + urssaf + shopify + order.shippingCost + cartonCost + config.extraFixed

  return {
    totalRevenue: order.totalPrice,
    totalCogs: linesCogs,
    fees: {
      urssaf,
      shopify,
      shipping: order.shippingCost,
      carton: cartonCost,
      extra: config.extraFixed
    },
    netProfit: order.totalPrice - totalCosts
  }
}
