import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import {
  computeLineConsumption,
  computeLineCogs,
  computeOrderProfit,
  DEFAULT_CONFIG
} from '@/lib/logic'

const prisma = new PrismaClient()

// GET /api/orders
export async function GET() {
  const orders = await prisma.order.findMany({
    include: {
      lines: true,
      carton: true
    },
    orderBy: { date: 'desc' }
  })
  return NextResponse.json(orders)
}

// POST /api/orders (Création + Calcul Profit)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    // Payload expected:
    // {
    //   orderRef: "#123",
    //   date: "2024-01-01",
    //   totalPrice: 50.0,
    //   shippingCost: 5.0,
    //   cartonId: "...",
    //   promoCode: "...",
    //   lines: [
    //     { type: 'RECIPE', recipeId: '...', units: 1, formatG: '100' },
    //     { type: 'CUSTOM', units: 1, formatG: '50', customComposition: JSON... },
    //     { type: 'PACK', packId: '...', units: 1 },
    //     { type: 'ACCESSORY', accessoryId: '...', units: 1 }
    //   ]
    // }

    // 1. Fetch referenced data for calculations
    const recipes = await prisma.recipe.findMany({ include: { items: true } })
    const packs = await prisma.pack.findMany({ include: { ingredients: true, recipes: true } })
    const ingredients = await prisma.ingredient.findMany()
    const sachets = await prisma.sachet.findMany()
    const cartons = await prisma.carton.findMany()
    const accessories = await prisma.accessory.findMany()

    // Map to objects for easier lookup
    const recipesMap = Object.fromEntries(recipes.map(r => [r.id, r]))
    const packsMap = Object.fromEntries(packs.map(p => [p.id, p]))
    const ingMap = Object.fromEntries(ingredients.map(i => [i.id, i]))
    const sachetsMap = Object.fromEntries(sachets.map(s => [s.format, s]))
    const cartonsMap = Object.fromEntries(cartons.map(c => [c.id, c]))
    const accMap = Object.fromEntries(accessories.map(a => [a.id, a]))

    // 2. Prepare Lines Creation & Calc
    let totalCogs = 0
    const linesToCreate = []

    for (const line of body.lines) {
      // Logic Consumption
      const consumption = computeLineConsumption(
        line,
        recipesMap as any,
        packsMap as any,
        DEFAULT_CONFIG
      )

      // Logic COGS
      const lineCogs = computeLineCogs(
        line,
        consumption,
        ingMap as any,
        sachetsMap as any,
        accMap as any,
        packsMap as any
      )

      totalCogs += lineCogs

      linesToCreate.push({
        type: line.type,
        recipeId: line.recipeId,
        packId: line.packId,
        accessoryId: line.accessoryId,
        units: line.units,
        formatG: line.formatG,
        customComposition: line.customComposition,
        costPrice: lineCogs
      })
    }

    // 3. Calc Order Profit
    const profitResult = computeOrderProfit(
      {
        totalPrice: parseFloat(body.totalPrice),
        shippingCost: parseFloat(body.shippingCost),
        cartonId: body.cartonId,
        promoPct: body.promoCode ? 0 : 0 // TODO: parse promo code logic if needed
      },
      totalCogs,
      cartonsMap as any,
      DEFAULT_CONFIG
    )

    // 4. Create Order Transactionally
    const order = await prisma.order.create({
      data: {
        orderRef: body.orderRef,
        date: new Date(body.date),
        totalPrice: parseFloat(body.totalPrice),
        shippingCost: parseFloat(body.shippingCost),
        cartonId: body.cartonId,
        promoCode: body.promoCode,

        // Calculated fields
        totalCogs: totalCogs,
        netProfit: profitResult.netProfit,
        urssafFee: profitResult.fees.urssaf,
        shopifyFee: profitResult.fees.shopify,
        extraFee: profitResult.fees.extra,

        lines: {
          create: linesToCreate
        }
      },
      include: { lines: true }
    })

    return NextResponse.json(order)

  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Error creating order' }, { status: 500 })
  }
}
