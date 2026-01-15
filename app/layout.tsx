import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rêves en Feuilles",
  description: "Gestion de stock et rentabilité",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <div className="flex h-screen bg-gray-50">
          {/* Sidebar */}
          <aside className="w-64 bg-slate-900 text-white p-6 hidden md:block">
            <h1 className="text-xl font-bold mb-8 text-green-400">Rêves en Feuilles</h1>
            <nav className="space-y-4">
              <a href="/dashboard" className="block py-2 px-4 rounded hover:bg-slate-800">Dashboard</a>
              <a href="/sales/new" className="block py-2 px-4 rounded hover:bg-slate-800 bg-green-900 text-green-100">Nouvelle Vente</a>
              <a href="/sales" className="block py-2 px-4 rounded hover:bg-slate-800">Historique Ventes</a>
              <div className="pt-4 border-t border-slate-700">
                <p className="px-4 text-xs text-slate-500 uppercase mb-2">Référentiels</p>
                <a href="/inventory" className="block py-2 px-4 rounded hover:bg-slate-800">Ingrédients & Sachets</a>
                <a href="/recipes" className="block py-2 px-4 rounded hover:bg-slate-800">Recettes</a>
                <a href="/packs" className="block py-2 px-4 rounded hover:bg-slate-800">Packs</a>
              </div>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
