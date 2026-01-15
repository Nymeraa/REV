import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/recipes
export async function GET() {
  const recipes = await prisma.recipe.findMany({
    include: {
      items: {
        include: {
          ingredient: true
        }
      }
    },
    orderBy: { name: 'asc' }
  })
  return NextResponse.json(recipes)
}

// POST /api/recipes
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, items } = body // items: [{ ingredientId, percentage }]

    const recipe = await prisma.recipe.create({
      data: {
        name,
        items: {
          create: items.map((item: any) => ({
            ingredientId: item.ingredientId,
            percentage: parseFloat(item.percentage)
          }))
        }
      }
    })

    return NextResponse.json(recipe)
  } catch (error) {
    return NextResponse.json({ error: 'Error creating recipe' }, { status: 500 })
  }
}
