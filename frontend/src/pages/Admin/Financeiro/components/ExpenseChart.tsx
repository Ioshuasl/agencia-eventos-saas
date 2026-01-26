import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as ReTooltip } from 'recharts';

export interface ExpenseData {
  name: string;
  value: number;
  color: string;
  [key: string]: any; 
}

interface ExpenseChartProps {
  data: ExpenseData[];
}

export const ExpenseChart: React.FC<ExpenseChartProps> = ({ data }) => {
  const hasData = data.length > 0;

  return (
    <div className="bg-white p-6 md:p-8 rounded-[2rem] border border-slate-200 h-fit shadow-sm">
      <h3 className="font-bold text-slate-800 text-lg mb-2">Despesas</h3>
      <p className="text-slate-400 text-sm mb-6 md:mb-8">Distribuição por categoria.</p>
      
      <div className="h-[220px] md:h-[250px] w-full mb-6 md:mb-8 relative">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <ReTooltip 
                formatter={(value: any) => {
                  if (typeof value === 'number') {
                    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                  }
                  return value;
                }}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                itemStyle={{ color: '#1e293b', fontWeight: 600, fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300 text-sm font-medium">
            Sem dados
          </div>
        )}
      </div>
      
      <div className="space-y-3 md:space-y-4">
        {hasData ? data.map((item, index) => (
          <div key={index} className="flex items-center justify-between group cursor-default">
            <div className="flex items-center gap-2 md:gap-3 overflow-hidden">
              <div 
                className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full transition-transform group-hover:scale-125 shrink-0" 
                style={{backgroundColor: item.color}}
              ></div>
              <span className="text-xs md:text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors truncate">
                {item.name}
              </span>
            </div>
            <span className="text-xs md:text-sm font-bold text-slate-800 whitespace-nowrap ml-2">
              {item.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>
        )) : (
            <div className="text-center py-4 bg-slate-50 rounded-xl">
                <span className="text-xs text-slate-400">Nenhuma despesa.</span>
            </div>
        )}
      </div>
    </div>
  );
};