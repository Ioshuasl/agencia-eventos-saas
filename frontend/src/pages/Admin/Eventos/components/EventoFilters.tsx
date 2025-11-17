// src/pages/Admin/Eventos/components/EventoFilters.tsx (Novo Arquivo)

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { XIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EventoStatusEnum } from "@/enum/EventoStatusEnum";

// --- Interfaces para os dados dos filtros ---
// (Assumindo que sua API de Clientes e Tipos de Evento retorna isso)
type ClienteListItem = {
  id: number;
  nome_fantasia: string;
}
type TipoEventoListItem = {
  id: number;
  nome: string;
}

// Interface para o estado dos filtros
export interface EventoFilterState {
  status?: EventoStatusEnum | string;
  clienteId?: number | string;
  tipoEventoId?: number | string;
  dataInicio?: string;
  dataFim?: string;
}

interface EventoFiltersProps {
  filters: EventoFilterState;
  onFilterChange: (filterName: keyof EventoFilterState, value: string) => void;
  onResetFilters: () => void;
  
  // Dados para popular os dropdowns
  clientesList: ClienteListItem[];
  tiposEventoList: TipoEventoListItem[];
}

const EventoFilters = ({ 
  filters, 
  onFilterChange, 
  onResetFilters,
  clientesList,
  tiposEventoList 
}: EventoFiltersProps) => {
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onFilterChange(name as keyof EventoFilterState, value);
  };

  const handleSelectChange = (filterName: keyof EventoFilterState, value: string) => {
    onFilterChange(filterName, value);
  };

  return (
    <div className="p-4 bg-white shadow-md rounded-lg mb-6">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        
        {/* Filtro Status */}
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-gray-700">Status</label>
          <Select 
            name="status"
            value={filters.status || ''} 
            onValueChange={(value) => handleSelectChange('status', value)}
          >
            <SelectTrigger id="status" className="w-full mt-1 bg-white">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value={EventoStatusEnum.Aprovado}>Aprovado</SelectItem>
              <SelectItem value={EventoStatusEnum.Orcamento}>Orçamento</SelectItem>
              <SelectItem value={EventoStatusEnum.Concluido}>Concluído</SelectItem>
              <SelectItem value={EventoStatusEnum.Finalizado}>Finalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Filtro Cliente */}
        <div>
          <label htmlFor="clienteId" className="block text-sm font-medium text-gray-700">Cliente</label>
          <Select 
            name="clienteId"
            value={String(filters.clienteId || 'all')} 
            onValueChange={(value) => handleSelectChange('clienteId', value)}
          >
            <SelectTrigger id="clienteId" className="w-full mt-1 bg-white">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Clientes</SelectItem>
              {clientesList.map((cliente) => (
                <SelectItem key={cliente.id} value={String(cliente.id)}>
                  {cliente.nome_fantasia}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Filtro Tipo de Evento */}
        <div>
          <label htmlFor="tipoEventoId" className="block text-sm font-medium text-gray-700">Tipo de Evento</label>
          <Select 
            name="tipoEventoId"
            value={String(filters.tipoEventoId || 'all')} 
            onValueChange={(value) => handleSelectChange('tipoEventoId', value)}
          >
            <SelectTrigger id="tipoEventoId" className="w-full mt-1 bg-white">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Tipos</SelectItem>
              {tiposEventoList.map((tipo) => (
                <SelectItem key={tipo.id} value={String(tipo.id)}>
                  {tipo.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Filtro Data Início */}
        <Input
          type="date"
          label="Data Início (De:)"
          id="dataInicio"
          name="dataInicio"
          value={filters.dataInicio || ''}
          onChange={handleInputChange}
        />
        
        {/* Filtro Data Fim */}
        <Input
          type="date"
          label="Data Fim (Até:)"
          id="dataFim"
          name="dataFim"
          value={filters.dataFim || ''}
          onChange={handleInputChange}
        />
        
        {/* Botão de Limpar */}
        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={onResetFilters}
          >
            <XIcon className="w-4 h-4 mr-2" />
            Limpar Filtros
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EventoFilters;