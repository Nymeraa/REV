import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/packs
export async function GET() {
  const packs = await prisma.pack.findMany({
    include: {
      recipes: { include: { recipe: true } },
      ingredients: { include: { ingredient: true } }
    },
    orderBy: { name: 'asc' }
  })
  return NextResponse.json(packs)
}

// POST /api/packs
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, sachetsCount, sachetFormat, recipeIds, ingredientItems } = body

    // recipeIds: string[]
    // ingredientItems: [{ ingredientId, quantityG }]

    const pack = await prisma.pack.create({
      data: {
        name,
        sachetsCount: parseInt(sachetsCount),
        sachetFormat,
        recipes: recipeIds ? {
          create: recipeIds.map((id: string) => ({ recipeId: id }))
        } : undefined,
        ingredients: ingredientItems ? {
          create: ingredientItems.map((item: any) => ({
             ingredientId: item.ingredientId,
             quantityG: parseFloat(item.quantityG)
          }))
        } : undefined
      }
    })

    return NextResponse.json(pack)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Error creating pack' }, { status: 500 })
  }
}
