import { useState } from 'react';
import { type PromotoraInterface as BasePromotoraInterface } from "../../../../types/Promotora/PromotoraInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { SituacaoPromotoraEnum } from "../../../../enum/SituacaoPromotoraEnum";
import { type PerfilPromotoraInterface } from '@/types/Promotora/PerfilPromotoraInterface';
import {
  PencilIcon, TrashIcon, MoreVertical, LayoutGrid, List, User, MapPin, Star, Check, Plus
} from "lucide-react";

import { Button } from '../../../../components/ui/Button';
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

// Interfaces Auxiliares
interface EnderecoInterface {
  cidade: string;
  estado: string;
}

type PromotoraComAvaliacoes = BasePromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  foto_url: string | null;
  endereco: EnderecoInterface;
};

interface PromotoraListProps {
  promotoras: PromotoraComAvaliacoes[];
  todosPerfis: PerfilPromotoraInterface[]; // Perfis vindos do backend para o seletor
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onQuickUpdate: (id: number, data: { situacao?: SituacaoPromotoraEnum, perfis?: number[] }) => void;
}

const PromotoraList = ({ promotoras, todosPerfis, onEdit, onDelete, onQuickUpdate }: PromotoraListProps) => {
  const [view, setView] = useState<'list' | 'grid'>('list');

  // Helper para renderizar o Seletor de Perfis (Reutilizável)
  const ProfileQuickEdit = ({ promotora }: { promotora: PromotoraComAvaliacoes }) => {
    const idsPerfisAtuais = promotora.perfis?.map(p => p.id) || [];

    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className="flex flex-wrap gap-1.5 items-center p-1.5 hover:bg-slate-50 rounded-xl transition-all group border border-transparent hover:border-slate-200 max-w-full">
            {promotora.perfis && promotora.perfis.length > 0 ? (
              promotora.perfis.slice(0, 2).map(p => (
                <Badge key={p.id} variant="secondary" className="bg-slate-100 text-slate-600 border-none px-2 py-0 text-[10px] uppercase font-bold">
                  {p.nome}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-slate-400 px-2 italic font-medium">Definir perfil</span>
            )}
            {promotora.perfis && promotora.perfis.length > 2 && (
              <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-1.5 rounded-md">+{promotora.perfis.length - 2}</span>
            )}
            <div className="ml-auto p-1 rounded-full bg-slate-100 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
              <Plus className="w-3 h-3" />
            </div>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 bg-white p-1 shadow-xl border-gray-300 rounded-2xl" align="start">
          <div className="flex flex-col gap-1.5">
            {todosPerfis.map(perfil => {
              const isSelected = idsPerfisAtuais.includes(perfil.id);
              return (
                <button
                  key={perfil.id}
                  className={cn(
                    "flex items-center justify-between p-2.5 rounded-xl text-sm transition-all",
                    isSelected ? "bg-red-50 text-red-700 font-bold" : "hover:bg-slate-50 text-slate-600"
                  )}
                  onClick={() => {
                    const novosIds = isSelected
                      ? idsPerfisAtuais.filter(id => id !== perfil.id)
                      : [...idsPerfisAtuais, perfil.id];
                    onQuickUpdate(promotora.id, { perfis: novosIds });
                  }}
                >
                  {perfil.nome}
                  {isSelected && <Check className="w-4 h-4 stroke-[3px]" />}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <>
      <div className="flex justify-end mb-4 gap-2">
        <Button variant={view === 'list' ? 'default' : 'ghost'} size="icon" onClick={() => setView('list')} className={cn(view === 'list' && "bg-[#e30613] hover:bg-[#e30613]/90")}>
          <List className="w-5 h-5" />
        </Button>
        <Button variant={view === 'grid' ? 'default' : 'ghost'} size="icon" onClick={() => setView('grid')} className={cn(view === 'grid' && "bg-[#e30613] hover:bg-[#e30613]/90")}>
          <LayoutGrid className="w-5 h-5" />
        </Button>
      </div>

      {/* --- MODO LISTA --- */}
      {view === 'list' && (
        <div className="bg-white shadow-lg rounded-lg overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left w-16"></th> {/* Avaliação (th null) */}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Foto</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Nome</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Perfis (Quick Edit)</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Situação</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Localização</th>
                  <th className="relative px-6 py-3 text-right"></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {promotoras.map((promotora) => {
                  const media = (promotora.avaliacoes?.reduce((a, b) => a + b.nota, 0) || 0) / (promotora.avaliacoes?.length || 1);

                  return (
                    <tr key={promotora.id} className="hover:bg-gray-50 transition-colors group">
                      {/* 1. Avaliação */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 font-bold text-gray-700">
                          <span>{promotora.avaliacoes?.length ? media.toFixed(1).replace('.', ',') : 'N/A'}</span>
                          <Star className={cn("w-4 h-4", promotora.avaliacoes?.length ? "text-yellow-500 fill-yellow-500" : "text-gray-300")} />
                        </div>
                      </td>

                      {/* Foto */}
                      <td className="px-4 py-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 border flex items-center justify-center">
                          {promotora.foto_url ? <img src={promotora.foto_url} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-gray-400" />}
                        </div>
                      </td>

                      {/* Nome */}
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900 cursor-pointer hover:underline" onClick={() => onEdit(promotora.id)}>
                        {promotora.nome}
                      </td>

                      {/* Perfis Inline */}
                      <td className="px-6 py-4">
                        <ProfileQuickEdit promotora={promotora} />
                      </td>

                      {/* Situação Inline */}
                      <td className="px-6 py-4">
                        <Select
                          value={promotora.situacao}
                          onValueChange={(val) => onQuickUpdate(promotora.id, { situacao: val as SituacaoPromotoraEnum })}
                        >
                          <SelectTrigger className={cn(
                            "h-8 w-28 text-[10px] font-bold uppercase",
                            promotora.situacao === SituacaoPromotoraEnum.ATIVO ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-700 border-red-200"
                          )}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={SituacaoPromotoraEnum.ATIVO}>Ativo</SelectItem>
                            <SelectItem value={SituacaoPromotoraEnum.INATIVO}>Inativo</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {promotora.endereco ? `${promotora.endereco.cidade}/${promotora.endereco.estado}` : <span className="italic text-gray-300">N/A</span>}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="rounded-full"><MoreVertical className="w-5 h-5" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => onEdit(promotora.id)}><PencilIcon className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600 font-semibold" onClick={() => onDelete(promotora.id)}><TrashIcon className="mr-2 h-4 w-4" /> Excluir</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODO GRADE --- */}
      {view === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {promotoras.map((promotora) => {
            const media = (promotora.avaliacoes?.reduce((a, b) => a + b.nota, 0) || 0) / (promotora.avaliacoes?.length || 1);

            return (
              <div key={promotora.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                <div className="relative h-48 bg-gray-100">
                  {/* Status Inline no Grid */}
                  <div className="absolute top-2 left-2 z-10">
                    <Select
                      value={promotora.situacao}
                      onValueChange={(val) => onQuickUpdate(promotora.id, { situacao: val as SituacaoPromotoraEnum })}
                    >
                      <SelectTrigger className={cn(
                        "h-7 text-[9px] font-bold uppercase backdrop-blur-sm",
                        promotora.situacao === SituacaoPromotoraEnum.ATIVO ? "bg-green-500/90 text-white border-transparent" : "bg-red-500/90 text-white border-transparent"
                      )}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={SituacaoPromotoraEnum.ATIVO}>Ativo</SelectItem>
                        <SelectItem value={SituacaoPromotoraEnum.INATIVO}>Inativo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Avaliação Floating */}
                  <div className="absolute top-2 right-2 bg-white/90 px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm font-bold text-xs text-gray-700">
                    <span>{promotora.avaliacoes?.length ? media.toFixed(1) : '0.0'}</span>
                    <Star className={cn("w-3 h-3", promotora.avaliacoes?.length ? "text-yellow-500 fill-yellow-500" : "text-gray-300")} />
                  </div>

                  {promotora.foto_url ? (
                    <img src={promotora.foto_url} className="w-full h-full object-cover" alt={promotora.nome} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><User className="w-16 h-16 text-gray-200" /></div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <h3 className="font-bold text-gray-900 truncate">{promotora.nome}</h3>
                    <p className="text-[10px] text-gray-400 font-medium">@{promotora.username}</p>
                  </div>

                  {/* Perfis Inline no Grid */}
                  <div>
                    <ProfileQuickEdit promotora={promotora} />
                  </div>

                  <div className="mt-auto pt-3 border-t border-gray-50 flex flex-col gap-1 text-[11px] text-gray-500">
                    <span className="flex items-center gap-1 truncate"><MapPin className="w-3 h-3 shrink-0" /> {promotora.endereco?.cidade || '---'}</span>
                    <div className="flex justify-between items-center mt-2">
                      <span className="font-semibold text-gray-800">{promotora.telefone}</span>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onEdit(promotora.id)}>
                        <PencilIcon className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};

export default PromotoraList;