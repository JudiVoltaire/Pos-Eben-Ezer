import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getTurnoActivo } from "@/actions/turno-actions";
import { PosLayout } from "@/components/pos/pos-layout";
import { AlertTriangle, Store } from "lucide-react";

async function PosContainer() {
  await connection();
  const data = await getTurnoActivo();

  if (!data.success || !data.turno) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#EDF1F6] text-[#0F172A] p-4 select-none">
        <div className="bg-white border border-slate-300 p-8 rounded-xl max-w-sm text-center shadow-lg">
          <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-3" strokeWidth={1.75} />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
            INICIANDO POS EBEN EZER
          </h2>
          <p className="text-xs text-slate-600 mb-4 leading-relaxed">
            {data.error || "Conectando con la base de datos de caja..."}
          </p>
          <Link
            href="/"
            className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Reintentar Conexión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PosLayout
      initialData={{
        turno: data.turno,
        categorias: data.categorias || [],
        productos: data.productos || [],
        toppingsFijos: data.toppingsFijos || [],
        usuarios: data.usuarios || [],
        pendientesRendir: data.pendientesRendir || [],
        ultimasVentas: data.ultimasVentas || [],
        fiadosPendientesCount: data.fiadosPendientesCount || 0,
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#EDF1F6] text-[#0F172A] select-none">
          <div className="w-12 h-12 rounded-xl bg-[#162032] border border-slate-700 flex items-center justify-center mb-3 shadow-md animate-pulse">
            <Store className="w-5 h-5 text-emerald-400" strokeWidth={1.75} />
          </div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-900">
            POS EBEN EZER · CAJA 01
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono">
            Cargando sistema de caja...
          </div>
        </div>
      }
    >
      <PosContainer />
    </Suspense>
  );
}
