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
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0E1117] text-[#E6EAF2] p-4 select-none">
        <div className="bg-[#131720] border border-[#252B3B] p-8 rounded-2xl max-w-sm text-center shadow-2xl">
          <AlertTriangle className="w-8 h-8 text-[#F59E0B] mx-auto mb-3" strokeWidth={1.75} />
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#E5E9F0] mb-2">
            INICIANDO POS EBEN EZER
          </h2>
          <p className="text-xs text-[#7D8597] mb-4 leading-relaxed">
            {data.error || "Conectando con la base de datos de caja..."}
          </p>
          <Link
            href="/"
            className="inline-block bg-[#10B981] hover:bg-[#059669] text-[#0B0F14] font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-colors cursor-pointer"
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
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0E1117] text-[#E6EAF2] select-none">
          <div className="w-12 h-12 rounded-xl bg-[#161B25] border border-[#252B3B] flex items-center justify-center mb-3 shadow-md animate-pulse">
            <Store className="w-5 h-5 text-amber-400" strokeWidth={1.75} />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#E6EAF2]">
            EBEN EZER POS
          </div>
          <div className="text-[11px] text-[#8B95A9] mt-1 font-mono">
            Cargando sistema de caja...
          </div>
        </div>
      }
    >
      <PosContainer />
    </Suspense>
  );
}
