// src/pages/Promotora/DashBoard/index.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { getMeusEventos } from '@/api/Promotora/promotoraService';
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import { Button } from '@/components/ui/Button';
import { toast } from 'react-toastify';
// ================== ALTERAÇÃO AQUI ==================
import { Eye, LogOut } from 'lucide-react'; // Adiciona o ícone LogOut
// ====================================================

// --- Função Helper Mantida ---

const formatDate = (dateString: string | null | undefined) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

// --- Componente Principal do Dashboard ---

const PromotoraDashboardPage = () => {
  const { logout } = useAuth();
  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchEventos = async () => {
      try {
        setIsLoading(true);
        const data = await getMeusEventos();
        setEventos(data);
      } catch (error) {
        toast.error('Erro ao buscar seus eventos. Tente novamente mais tarde.');
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEventos();
  }, []);

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <title>Meus Eventos</title>
      
      {/* =================================================== */}
      {/* CABEÇALHO REFATORADO (Moderno e Intuitivo)     */}
      {/* =================================================== */}
      <div className="flex justify-between items-center mb-6">
        <div>
          {/* Título responsivo: menor no celular, maior no desktop */}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Meus Eventos
          </h1>
          <p className="mt-1 text-md text-gray-600">
            Acompanhe seus eventos.
          </p>
        </div>
        
        {/* Botão de Logout como ícone */}
        <Button
          variant="ghost" // 'Ghost' é mais simples e moderno
          size="icon"       // Botão de ícone
          onClick={handleLogout}
          aria-label="Sair" // Importante para acessibilidade
          className="text-gray-500 hover:text-[#e30613] hover:bg-red-50"
        >
          <LogOut className="w-5 h-5" />
        </Button>
      </div>
      {/* =================================================== */}
      {/* FIM DA REFATORAÇÃO DO CABEÇALHO                  */}
      {/* =================================================== */}

      {/* Conteúdo (Lista de Eventos) - Sem alteração */}
      <div>
        {/* Estado de Carregamento */}
        {isLoading && (
          <div className="p-12 text-center text-gray-500">
            Carregando eventos...
          </div>
        )}

        {/* Estado Vazio */}
        {!isLoading && eventos.length === 0 && (
          <div className="p-12 text-center text-gray-500">
            Você ainda não foi alocada a nenhum evento aprovado.
          </div>
        )}

        {/* Lógica de Responsividade (Cards/Tabela) - Sem alteração */}
        {!isLoading && eventos.length > 0 && (
          <div>
            
            {/* 1. VISÃO DE CARDS (CELULAR) */}
            <div className="space-y-4 sm:hidden">
              {eventos.map((evento) => (
                <div 
                  key={evento.id} 
                  className="bg-white shadow-lg rounded-lg p-4 border border-gray-200"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {evento.cliente?.nome_fantasia || 'N/A'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {evento.tipo_evento?.nome || 'N/A'}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/promotora/eventos/${evento.id}`} title="Visualizar Detalhes">
                        <Eye className="w-5 h-5 text-gray-500" />
                      </Link>
                    </Button>
                  </div>
                  <div className="mt-4 border-t border-gray-100 pt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                    <div className="text-sm">
                      <span className="text-gray-500">Data Início:</span>
                      <strong className="block text-gray-800">
                        {formatDate(evento.data_inicio)}
                      </strong>
                    </div>
                     <div className="text-sm">
                      <span className="text-gray-500">Data Fim:</span>
                      <strong className="block text-gray-800">
                        {formatDate(evento.data_fim)}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 2. VISÃO DE TABELA (TABLET/DESKTOP) */}
            <div className="hidden sm:block bg-white shadow-lg rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto divide-y divide-gray-200">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Cliente</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Tipo de Evento</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Data</th>
                      <th className="relative px-6 py-3 text-right">
                        <span className="sr-only">Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {eventos.map((evento) => (
                      <tr key={evento.id} className="hover:bg-gray-50 transition-all duration-200">
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {evento.cliente?.nome_fantasia || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {evento.tipo_evento?.nome || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {formatDate(evento.data_inicio)} - {formatDate(evento.data_fim)}
                        </td>
                        <td className="px-6 py-4 text-sm text-right font-medium">
                          <Button variant="ghost" size="icon" asChild>
                            <Link to={`/promotora/eventos/${evento.id}`} title="Visualizar Detalhes">
                              <Eye className="w-5 h-5 text-gray-500" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PromotoraDashboardPage;