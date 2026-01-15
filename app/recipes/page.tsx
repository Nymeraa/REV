'use client'
import { useState, useEffect } from 'react'

export default function RecipesPage() {
  const [recipes, setRecipes] = useState([])

  useEffect(() => {
    fetch('/api/recipes').then(res => res.json()).then(setRecipes)
  }, [])

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Recettes</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          + Nouvelle Recette
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recipes.map((r: any) => (
          <div key={r.id} className="bg-white p-6 rounded shadow border-l-4 border-blue-500">
            <h3 className="text-lg font-bold mb-2">{r.name}</h3>
            <div className="text-sm text-gray-600 mb-4">
               {r.items.map((item: any) => (
                 <div key={item.id} className="flex justify-between">
                   <span>{item.ingredient.name}</span>
                   <span className="font-mono">{item.percentage}%</span>
                 </div>
               ))}
            </div>
            {/* Simulation coût pour 100g */}
            <div className="pt-2 border-t text-xs text-gray-500">
               Coût Matière (100g) : {(r.items.reduce((acc: number, item: any) => acc + (100 * (item.percentage/100) * item.ingredient.unitCost), 0)).toFixed(2)} €
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
