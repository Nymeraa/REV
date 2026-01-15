export default function DashboardPage() {
  return (
    <div className="space-y-6">
       <h1 className="text-3xl font-bold">Dashboard</h1>
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white p-6 rounded shadow">
            <h3 className="text-gray-500 uppercase text-xs font-bold mb-2">Ventes du mois</h3>
            <p className="text-3xl font-bold">1,250.00 €</p>
         </div>
         <div className="bg-white p-6 rounded shadow">
            <h3 className="text-gray-500 uppercase text-xs font-bold mb-2">Profit Net Est.</h3>
            <p className="text-3xl font-bold text-green-600">450.00 €</p>
         </div>
         <div className="bg-white p-6 rounded shadow">
            <h3 className="text-gray-500 uppercase text-xs font-bold mb-2">Alertes Stock</h3>
            <p className="text-3xl font-bold text-red-600">3</p>
         </div>
       </div>

       <div className="mt-8">
         <h2 className="text-xl font-bold mb-4">Actions Rapides</h2>
         <div className="flex gap-4">
            <button className="bg-blue-600 text-white px-4 py-2 rounded">Saisir une vente</button>
            <button className="bg-gray-200 text-gray-800 px-4 py-2 rounded">Recalculer Stock</button>
         </div>
       </div>
    </div>
  )
}
