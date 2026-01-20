import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths, getDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// --- MODAL ---
export const CustomModal = ({ isOpen, onClose, children, className = "" }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-all">
      <div className="absolute inset-0" onClick={onClose}></div>
      <div className={`relative bg-white w-full rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200 ${className}`}>
        {children}
      </div>
    </div>
  );
};

// --- AVATAR ---
export const SimpleAvatar = ({ src, alt, fallbackIcon: Icon }: any) => (
  <div className="h-10 w-10 rounded-full border border-slate-100 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
    {src ? (
      <img src={src} alt={alt} className="h-full w-full object-cover" />
    ) : (
      <Icon className="text-slate-400" size={18} />
    )}
  </div>
);

// --- CALENDÁRIO ---
export const CustomCalendar = ({ selectedDate, onSelect }: { selectedDate: Date, onSelect: (d: Date) => void }) => {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(selectedDate));
  
  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const startDayIndex = getDay(startOfMonth(currentMonth)); 
  const emptyDays = Array(startDayIndex).fill(null);
  const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-4 px-2">
        <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ChevronLeft size={20}/></button>
        <span className="font-bold text-slate-800 capitalize">{format(currentMonth, 'MMMM yyyy', { locale: ptBR })}</span>
        <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ChevronRight size={20}/></button>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map(d => <div key={d} className="text-center text-[10px] font-bold text-slate-400 uppercase">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {emptyDays.map((_, i) => <div key={`empty-${i}`} />)}
        {days.map((day) => {
          const isSelected = isSameDay(day, selectedDate);
          const isCurrentDay = isToday(day);
          return (
            <button
              key={day.toISOString()}
              onClick={() => onSelect(day)}
              className={`h-9 w-9 rounded-xl flex items-center justify-center text-sm font-medium transition-all ${isSelected ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-700 hover:bg-blue-50'} ${isCurrentDay && !isSelected ? 'border border-blue-200 bg-blue-50/50' : ''}`}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  );
};