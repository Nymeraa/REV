'use client'
import { useState, useEffect } from 'react'

export default function NewSalePage() {
  // Référentiels
  const [recipes, setRecipes] = useState([])
  const [packs, setPacks] = useState([])
  const [ingredients, setIngredients] = useState([])
  const [sachets, setSachets] = useState([])
  const [cartons, setCartons] = useState([])
  const [accessories, setAccessories] = useState([])

  // Form State
  const [orderRef, setOrderRef] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [totalPrice, setTotalPrice] = useState('')
  const [shippingCost, setShippingCost] = useState('')
  const [cartonId, setCartonId] = useState('')
  const [promoCode, setPromoCode] = useState('')

  const [lines, setLines] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/recipes').then(r => r.json()),
      fetch('/api/packs').then(r => r.json()),
      fetch('/api/ingredients').then(r => r.json()),
      fetch('/api/sachets').then(r => r.json()),
      fetch('/api/cartons').then(r => r.json().catch(() => [])),
      fetch('/api/accessories').then(r => r.json().catch(() => []))
    ]).then(([r, p, i, s, c, a]) => {
      setRecipes(r)
      setPacks(p)
      setIngredients(i)
      setSachets(s)
      setCartons(c || [])
      setAccessories(a || [])
    })
  }, [])

  const addLine = (type: string) => {
    setLines([...lines, {
      type,
      units: 1,
      formatG: '100',
      recipeId: '',
      packId: '',
      accessoryId: '',
      customComposition: '[]'
    }])
  }

  const updateLine = (index: number, field: string, value: any) => {
    const newLines = [...lines]
    newLines[index][field] = value
    setLines(newLines)
  }

  const removeLine = (index: number) => {
    setLines(lines.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const payload = {
      orderRef,
      date,
      totalPrice,
      shippingCost,
      cartonId: cartonId || null,
      promoCode: promoCode || null,
      lines
    }

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    if (res.ok) {
      alert('Commande créée !')
      window.location.href = '/sales'
    } else {
      alert('Erreur création commande')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <h1 className="text-2xl font-bold">Nouvelle Vente</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* En-tête Commande */}
        <div className="bg-white p-6 rounded shadow grid grid-cols-2 md:grid-cols-3 gap-4">
           <div>
             <label htmlFor="orderRef" className="block text-sm font-medium text-gray-700">Réf. Commande</label>
             <input id="orderRef" data-testid="order-ref" type="text" required className="mt-1 block w-full border rounded p-2"
                value={orderRef} onChange={e => setOrderRef(e.target.value)} placeholder="#100X" />
           </div>
           <div>
             <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
             <input id="date" data-testid="order-date" type="date" required className="mt-1 block w-full border rounded p-2"
                value={date} onChange={e => setDate(e.target.value)} />
           </div>
           <div>
             <label htmlFor="cartonId" className="block text-sm font-medium text-gray-700">Carton</label>
             <select id="cartonId" data-testid="order-carton" className="mt-1 block w-full border rounded p-2"
                value={cartonId} onChange={e => setCartonId(e.target.value)}>
                <option value="">-- Aucun --</option>
                {cartons.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
             </select>
           </div>
           <div>
             <label htmlFor="totalPrice" className="block text-sm font-medium text-gray-700">Total Payé (TTC)</label>
             <input id="totalPrice" data-testid="order-price" type="number" step="0.01" required className="mt-1 block w-full border rounded p-2"
                value={totalPrice} onChange={e => setTotalPrice(e.target.value)} />
           </div>
           <div>
             <label htmlFor="shippingCost" className="block text-sm font-medium text-gray-700">Frais Port Payés (par moi)</label>
             <input id="shippingCost" data-testid="shipping-cost" type="number" step="0.01" required className="mt-1 block w-full border rounded p-2"
                value={shippingCost} onChange={e => setShippingCost(e.target.value)} />
           </div>
           <div>
             <label htmlFor="promoCode" className="block text-sm font-medium text-gray-700">Code Promo</label>
             <input id="promoCode" data-testid="promo-code" type="text" className="mt-1 block w-full border rounded p-2"
                value={promoCode} onChange={e => setPromoCode(e.target.value)} />
           </div>
        </div>

        {/* Lignes */}
        <div className="bg-white p-6 rounded shadow space-y-4">
           <div className="flex justify-between items-center">
             <h2 className="text-xl font-semibold">Lignes</h2>
             <div className="space-x-2">
                <button type="button" onClick={() => addLine('RECIPE')} data-testid="btn-add-recipe" className="bg-green-100 text-green-800 px-3 py-1 rounded text-sm">+ Recette</button>
                <button type="button" onClick={() => addLine('PACK')} data-testid="btn-add-pack" className="bg-purple-100 text-purple-800 px-3 py-1 rounded text-sm">+ Pack</button>
                <button type="button" onClick={() => addLine('ACCESSORY')} data-testid="btn-add-accessory" className="bg-gray-100 text-gray-800 px-3 py-1 rounded text-sm">+ Accessoire</button>
             </div>
           </div>

           {lines.length === 0 && <p className="text-gray-400 italic text-center py-4">Aucune ligne.</p>}

           {lines.map((line, idx) => (
             <div key={idx} className="border p-4 rounded bg-gray-50 relative" data-testid={`line-${idx}`}>
                <button type="button" onClick={() => removeLine(idx)} className="absolute top-2 right-2 text-red-500 hover:text-red-700">×</button>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Type Label */}
                  <div className="md:col-span-4 font-bold text-xs uppercase text-gray-500">{line.type}</div>

                  {/* Produit Select */}
                  <div className="md:col-span-2">
                     <label htmlFor={`line-product-${idx}`} className="block text-xs text-gray-500">Produit</label>
                     {line.type === 'RECIPE' && (
                       <select id={`line-product-${idx}`} data-testid={`line-product-${idx}`} className="w-full border p-1 rounded" value={line.recipeId} onChange={e => updateLine(idx, 'recipeId', e.target.value)}>
                         <option value="">Choisir...</option>
                         {recipes.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                       </select>
                     )}
                     {line.type === 'PACK' && (
                       <select id={`line-product-${idx}`} data-testid={`line-product-${idx}`} className="w-full border p-1 rounded" value={line.packId} onChange={e => updateLine(idx, 'packId', e.target.value)}>
                         <option value="">Choisir...</option>
                         {packs.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                       </select>
                     )}
                     {line.type === 'ACCESSORY' && (
                       <select id={`line-product-${idx}`} data-testid={`line-product-${idx}`} className="w-full border p-1 rounded" value={line.accessoryId} onChange={e => updateLine(idx, 'accessoryId', e.target.value)}>
                         <option value="">Choisir...</option>
                         {accessories.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
                       </select>
                     )}
                  </div>

                  {/* Quantité */}
                  <div>
                    <label htmlFor={`line-units-${idx}`} className="block text-xs text-gray-500">Unités</label>
                    <input id={`line-units-${idx}`} data-testid={`line-units-${idx}`} type="number" min="1" className="w-full border p-1 rounded"
                       value={line.units} onChange={e => updateLine(idx, 'units', parseInt(e.target.value))} />
                  </div>

                  {/* Format (si applicable) */}
                  {(line.type === 'RECIPE' || line.type === 'CUSTOM') && (
                     <div>
                       <label htmlFor={`line-format-${idx}`} className="block text-xs text-gray-500">Format</label>
                       <select id={`line-format-${idx}`} data-testid={`line-format-${idx}`} className="w-full border p-1 rounded" value={line.formatG} onChange={e => updateLine(idx, 'formatG', e.target.value)}>
                          {sachets.map((s: any) => <option key={s.id} value={s.format}>{s.format}g</option>)}
                       </select>
                     </div>
                  )}
                </div>
             </div>
           ))}
        </div>

        <div className="flex justify-end">
          <button type="submit" data-testid="submit-order" className="bg-green-600 text-white px-6 py-3 rounded font-bold shadow hover:bg-green-700">
            Enregistrer la Vente
          </button>
        </div>
      </form>
    </div>
  )
}
