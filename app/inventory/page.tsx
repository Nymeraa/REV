'use client'
import { useState, useEffect } from 'react'

export default function InventoryPage() {
  const [ingredients, setIngredients] = useState([])
  const [sachets, setSachets] = useState([])

  useEffect(() => {
    fetch('/api/ingredients').then(res => res.json()).then(setIngredients)
    fetch('/api/sachets').then(res => res.json()).then(setSachets)
  }, [])

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">Inventaire</h1>

      {/* Ingrédients */}
      <div className="bg-white p-6 rounded shadow">
        <h2 className="text-xl font-semibold mb-4">Ingrédients (g)</h2>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-gray-500 text-sm">
              <th className="py-2">Nom</th>
              <th className="py-2">Stock Actuel</th>
              <th className="py-2">Seuil</th>
              <th className="py-2">Coût (€/g)</th>
              <th className="py-2">Statut</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map((ing: any) => {
               let statusColor = "text-green-600"
               let statusText = "OK"
               if (ing.stockCurrent <= ing.threshold) {
                 statusColor = "text-red-600 font-bold"
                 statusText = "ALERTE"
               } else if (ing.stockCurrent <= ing.threshold * 1.5) {
                 statusColor = "text-orange-500"
                 statusText = "WARNING"
               }

               return (
                <tr key={ing.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-3">{ing.name}</td>
                  <td className="py-3 font-mono">{ing.stockCurrent?.toFixed(1)}</td>
                  <td className="py-3 text-gray-500">{ing.threshold}</td>
                  <td className="py-3 text-gray-500">{ing.unitCost}</td>
                  <td className={`py-3 ${statusColor}`}>{statusText}</td>
                </tr>
               )
            })}
          </tbody>
        </table>
      </div>

      {/* Sachets */}
      <div className="bg-white p-6 rounded shadow">
        <h2 className="text-xl font-semibold mb-4">Sachets (unités)</h2>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-gray-500 text-sm">
              <th className="py-2">Format</th>
              <th className="py-2">Stock Actuel</th>
              <th className="py-2">Seuil</th>
              <th className="py-2">Coût Uni.</th>
              <th className="py-2">Statut</th>
            </tr>
          </thead>
          <tbody>
            {sachets.map((s: any) => {
               let statusColor = "text-green-600"
               let statusText = "OK"
               if (s.stockCurrent <= s.threshold) {
                 statusColor = "text-red-600 font-bold"
                 statusText = "ALERTE"
               } else if (s.stockCurrent <= s.threshold * 1.5) {
                 statusColor = "text-orange-500"
                 statusText = "WARNING"
               }

               return (
                <tr key={s.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-3">{s.format}g</td>
                  <td className="py-3 font-mono">{s.stockCurrent}</td>
                  <td className="py-3 text-gray-500">{s.threshold}</td>
                  <td className="py-3 text-gray-500">{s.unitCost} €</td>
                  <td className={`py-3 ${statusColor}`}>{statusText}</td>
                </tr>
               )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
