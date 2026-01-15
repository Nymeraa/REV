import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/ingredients
export async function GET() {
  const ingredients = await prisma.ingredient.findMany({
    orderBy: { name: 'asc' }
  })
  return NextResponse.json(ingredients)
}

// POST /api/ingredients
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, unitCost, stockInitial, threshold } = body

    const ingredient = await prisma.ingredient.create({
      data: {
        name,
        unitCost: parseFloat(unitCost),
        stockInitial: parseFloat(stockInitial),
        stockCurrent: parseFloat(stockInitial), // Init to same
        threshold: parseFloat(threshold)
      }
    })

    // Create initial stock movement
    if (ingredient.stockInitial > 0) {
      await prisma.stockMovement.create({
        data: {
          type: 'ADJUSTMENT',
          targetType: 'INGREDIENT',
          ingredientId: ingredient.id,
          amount: ingredient.stockInitial,
          reason: 'Initial Stock'
        }
      })
    }

    return NextResponse.json(ingredient)
  } catch (error) {
    return NextResponse.json({ error: 'Error creating ingredient' }, { status: 500 })
  }
}
