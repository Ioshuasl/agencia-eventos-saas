import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface FinancialStatsProps {
  totalReceber: number;
  totalPagar: number;
}

export const FinancialStats: React.FC<FinancialStatsProps> = ({ totalReceber, totalPagar }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      {/* Card A Receber */}
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-500 p-6 md:p-8 rounded-3xl text-white shadow-lg shadow-emerald-500/20 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform scale-150">
          <TrendingUp size={100} />
        </div>
        
        <div className="flex items-center justify-between mb-4 md:mb-6 relative z-10">
          <div className="p-2 md:p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
            <TrendingUp size={20} className="md:w-6 md:h-6" />
          </div>
          <span className="text-[10px] font-bold bg-emerald-800/30 px-2 md:px-3 py-1 rounded-full backdrop-blur-md uppercase tracking-wider border border-emerald-400/20 whitespace-nowrap">
            A Receber
          </span>
        </div>
        
        <h3 className="text-2xl md:text-3xl font-bold mb-1 tracking-tight relative z-10 break-all">
          {totalReceber.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </h3>
        <p className="text-emerald-100 text-xs md:text-sm relative z-10 font-medium opacity-80">
          Previsão de entrada
        </p>
      </div>
      
      {/* Card A Pagar */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 text-rose-50 opacity-50 group-hover:scale-110 transition-transform">
           <TrendingDown size={120} />
        </div>

        <div className="flex items-center justify-between mb-4 md:mb-6 relative z-10">
          <div className="p-2 md:p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <TrendingDown size={20} className="md:w-6 md:h-6" />
          </div>
          <span className="text-[10px] font-bold bg-rose-50 text-rose-600 px-2 md:px-3 py-1 rounded-full uppercase tracking-wider border border-rose-100 whitespace-nowrap">
            A Pagar
          </span>
        </div>
        
        <h3 className="text-2xl md:text-3xl font-bold mb-1 tracking-tight text-slate-800 relative z-10 break-all">
          {totalPagar.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </h3>
        <p className="text-slate-400 text-xs md:text-sm relative z-10 font-medium">
          Compromissos
        </p>
      </div>
    </div>
  );
};