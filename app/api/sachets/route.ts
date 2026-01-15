import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/sachets
export async function GET() {
  const sachets = await prisma.sachet.findMany({
    orderBy: { format: 'asc' }
  })
  return NextResponse.json(sachets)
}

// POST /api/sachets
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { format, unitCost, stockInitial, threshold } = body

    const sachet = await prisma.sachet.create({
      data: {
        format,
        unitCost: parseFloat(unitCost),
        stockInitial: parseInt(stockInitial),
        stockCurrent: parseInt(stockInitial),
        threshold: parseInt(threshold)
      }
    })

    if (sachet.stockInitial > 0) {
      await prisma.stockMovement.create({
        data: {
          type: 'ADJUSTMENT',
          targetType: 'SACHET',
          sachetId: sachet.id,
          amount: sachet.stockInitial,
          reason: 'Initial Stock'
        }
      })
    }

    return NextResponse.json(sachet)
  } catch (error) {
    return NextResponse.json({ error: 'Error creating sachet' }, { status: 500 })
  }
}
