//import { format } from 'date-fns';

export const formatTime = (timeStr: string | null | undefined) => {
  if (!timeStr) return '--:--';
  if (timeStr.includes('T')) {
    const date = new Date(timeStr);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  return timeStr.substring(0, 5);
};

export const formatMoney = (val: number | string) => {
  return Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};