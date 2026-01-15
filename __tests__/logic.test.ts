import { describe, it, expect } from 'vitest'
import {
  computeLineConsumption,
  computeLineCogs,
  computeOrderProfit,
  Ingredient,
  Recipe,
  Sachet,
  Carton,
  Accessory,
  Pack,
  DEFAULT_CONFIG
} from '../lib/logic'

// MOCK DATA
const ing1: Ingredient = { id: 'ing1', name: 'Thé', unitCost: 0.035, stockInitial: 1000, stockCurrent: 1000 }
const ing2: Ingredient = { id: 'ing2', name: 'Fruit', unitCost: 0.050, stockInitial: 1000, stockCurrent: 1000 }
const ingredients = { 'ing1': ing1, 'ing2': ing2 }

const recipe1: Recipe = {
  id: 'r1',
  items: [
    { ingredientId: 'ing1', percentage: 80 },
    { ingredientId: 'ing2', percentage: 20 }
  ]
}
const recipes = { 'r1': recipe1 }

const sachet100: Sachet = { id: 's100', format: '100', unitCost: 0.15 }
const sachet50: Sachet = { id: 's50', format: '50', unitCost: 0.10 }
const sachets = { '100': sachet100, '50': sachet50 }

const pack1: Pack = {
  id: 'p1',
  name: 'Pack Test',
  sachetFormat: '50',
  sachetsCount: 1,
  recipes: [{ recipeId: 'r1' }],
  ingredients: []
}
const packs = { 'p1': pack1 }

const carton: Carton = { id: 'c1', name: 'Box', unitCost: 0.50 }
const cartons = { 'c1': carton }

describe('Logic: Line Consumption', () => {
  it('should calculate consumption for a recipe line correctly including loss', () => {
    // 1 unit of 100g recipe1 (80g ing1, 20g ing2)
    // Loss per ingredient per unit = 0.25g
    const line = { type: 'RECIPE', units: 1, formatG: '100', recipeId: 'r1' }
    const result = computeLineConsumption(line, recipes, packs, DEFAULT_CONFIG)

    expect(result).toHaveLength(2)

    // Ing1: 80g + 0.25g = 80.25
    const r1 = result.find(r => r.ingredientId === 'ing1')
    expect(r1?.amountG).toBeCloseTo(80.25)
    expect(r1?.lossG).toBeCloseTo(0.25)

    // Ing2: 20g + 0.25g = 20.25
    const r2 = result.find(r => r.ingredientId === 'ing2')
    expect(r2?.amountG).toBeCloseTo(20.25)
    expect(r2?.lossG).toBeCloseTo(0.25)
  })

  it('should scale consumption with units', () => {
    // 2 units of 100g recipe1
    const line = { type: 'RECIPE', units: 2, formatG: '100', recipeId: 'r1' }
    const result = computeLineConsumption(line, recipes, packs, DEFAULT_CONFIG)

    // Ing1: (80g * 2) + (0.25g * 2) = 160 + 0.5 = 160.5
    const r1 = result.find(r => r.ingredientId === 'ing1')
    expect(r1?.amountG).toBeCloseTo(160.5)
  })

  it('should calculate consumption for CUSTOM line', () => {
    const customJson = JSON.stringify([{ ingredientId: 'ing1', percentage: 100 }])
    const line = { type: 'CUSTOM', units: 1, formatG: '50', customComposition: customJson }
    const result = computeLineConsumption(line, recipes, packs, DEFAULT_CONFIG)

    // Ing1: 50g + 0.25g = 50.25
    expect(result).toHaveLength(1)
    expect(result[0].amountG).toBeCloseTo(50.25)
  })
})

describe('Logic: Line COGS', () => {
  it('should calculate COGS for recipe line (Mat + Sachet + Loss)', () => {
    const line = { type: 'RECIPE', units: 1, formatG: '100', recipeId: 'r1' }
    const consumption = computeLineConsumption(line, recipes, packs, DEFAULT_CONFIG)
    const cogs = computeLineCogs(line, consumption, ingredients, sachets, {}, packs)

    // Cost Ing1: 80.25 * 0.035 = 2.80875
    // Cost Ing2: 20.25 * 0.050 = 1.0125
    // Mat Cost: 3.82125
    // Sachet 100 Cost: 0.15
    // Total: 3.97125

    expect(cogs).toBeCloseTo(3.97125)
  })

  it('should calculate COGS for Pack (Mat + Sachet(s) + Loss)', () => {
    const line = { type: 'PACK', units: 1, packId: 'p1' }
    const consumption = computeLineConsumption(line, recipes, packs, DEFAULT_CONFIG)
    // Pack 1 contains 1 recipe1 (50g format)
    // Ing1: (50*0.8) + 0.25 = 40.25 -> Cost: 40.25 * 0.035 = 1.40875
    // Ing2: (50*0.2) + 0.25 = 10.25 -> Cost: 10.25 * 0.050 = 0.5125
    // Mat Cost: 1.92125
    // Sachet 50 Cost: 0.10 * 1 = 0.10
    // Total: 2.02125

    const cogs = computeLineCogs(line, consumption, ingredients, sachets, {}, packs)
    expect(cogs).toBeCloseTo(2.02125)
  })
})

describe('Logic: Order Profit', () => {
  it('should calculate net profit correctly', () => {
    const order = {
      totalPrice: 50.00,
      shippingCost: 5.00,
      cartonId: 'c1'
    }
    const linesCogs = 10.00

    const profit = computeOrderProfit(order, linesCogs, cartons, DEFAULT_CONFIG)

    // Revenue: 50
    // COGS: 10
    // URSSAF: 50 * 0.123 = 6.15
    // Shopify: (50 * 0.015) + 0.25 = 0.75 + 0.25 = 1.00
    // Shipping: 5.00
    // Carton: 0.50
    // Extra: 0.05
    // Total Costs: 10 + 6.15 + 1.00 + 5.00 + 0.50 + 0.05 = 22.70
    // Net Profit: 50 - 22.70 = 27.30

    expect(profit.netProfit).toBeCloseTo(27.30)
    expect(profit.fees.urssaf).toBeCloseTo(6.15)
    expect(profit.fees.shopify).toBeCloseTo(1.00)
  })
})
