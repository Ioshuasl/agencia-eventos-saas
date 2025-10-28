import api from '../api';
// Importa a interface principal do Evento e ItemEvento
import type { EventoInterface } from '../../types/Evento/EventoInterface'; 
import type { ItemEventoInterface } from '../../types/Evento/ItemEventoInterface';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';

// --- (NOVO) ---
// Define a estrutura das informações de paginação retornadas pela API
export type PaginationInfo = {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
};

// --- (NOVO) ---
// Define a estrutura da resposta completa do endpoint getEventoById
export type GetEventoByIdResponse = {
  evento: EventoInterface;
  fotoPagination: PaginationInfo; // Inclui informações de paginação das fotos
};
// -------------

// --- Tipos de Payload (mantidos da refatoração anterior) ---

// Tipo para os dados de criação de um item de evento
type ItemEventoCreationPayload = Omit<ItemEventoInterface, 'id' | 'evento_id' | 'valor_total'> & {
    // Adiciona valor_unitario como number (se o backend espera number) ou string (se espera string)
    // Vamos assumir que o backend espera number aqui, baseado no EventoController create/update
    valor_unitario: number; 
};

// Tipo para a diária no payload da API
type EventoDiariaPayload = {
  data_trabalho: string; // Deve ser uma string ISO (ex: "2025-10-27T00:00:00.000Z")
  cache_dia: number;
};

// Payload para promotora
type EventoPromotoraPayload = {
  promotora_id: number;
  diarias: EventoDiariaPayload[]; 
};

// Payload para fornecedor
type EventoFornecedorPayload = {
  fornecedor_id: number;
  valor: number | null; // Controller espera number ou null
  item_descricao: string | null;
};

// Payload principal para Create/Update
export type EventoApiPayload = Omit<EventoInterface, 
  'id' | 'cliente' | 'usuario' | 'itens' | 
  'detalhesPromotoras' | 'detalhesFornecedores' | 
  'registros_ponto' | 'fotos' | 'formularios' // formulários também não é enviado diretamente
> & {
  // Ajusta tipos numéricos para corresponder ao backend
  valor: number; 
  valor_recebido?: number | null; 
  valor_promotoras?: number | null; 
  lucro?: number | null; 
  // Usa os payloads definidos acima
  itens?: ItemEventoCreationPayload[];
  promotoras?: EventoPromotoraPayload[]; 
  fornecedores?: EventoFornecedorPayload[];
};

// --- Funções da API ---

/**
 * Busca a lista de eventos (sem alterações).
 */
export const getEventos = async (status?: EventoStatusEnum): Promise<EventoInterface[]> => {
  const response = await api.get('/eventos', { params: { status } });
  return response.data;
};

/**
 * Busca a lista de orçamentos (sem alterações).
 */
export const getOrcamentos = async (): Promise<EventoInterface[]> => {
  const response = await api.get('/orcamentos');
  return response.data;
};


/**
 * Busca os dados detalhados de um evento específico pelo ID,
 * incluindo paginação para as fotos.
 * Rota: GET /api/eventos/:id
 * @param id O ID do evento.
 * @param page O número da página de fotos a ser buscada (opcional, padrão 1).
 * @param pageSize O número de fotos por página (opcional, padrão 10).
 * @returns Uma Promise que resolve com o objeto { evento, fotoPagination }.
 */
export const getEventoById = async (
    id: number, 
    page?: number,      // <-- Parâmetro opcional
    pageSize?: number   // <-- Parâmetro opcional
): Promise<GetEventoByIdResponse> => { // <-- Tipo de retorno atualizado
  
  // Monta os query parameters para a paginação
  const params: { page?: number; pageSize?: number } = {};
  if (page) params.page = page;
  if (pageSize) params.pageSize = pageSize;

  // Faz a requisição incluindo os parâmetros de paginação
  const response = await api.get(`/eventos/${id}`, { params: params }); 
  
  // Log para verificar a resposta completa
  console.log("Resposta getEventoById:", response.data); 

  // Retorna a nova estrutura { evento, fotoPagination }
  return response.data; 
};


/**
 * Cria um novo evento (sem alterações).
 */
export const createEvento = async (data: EventoApiPayload): Promise<EventoInterface> => {
  const response = await api.post('/eventos', data); // Rota base
  // A resposta da criação no backend retorna apenas o evento, sem paginação
  // Se o backend foi alterado para retornar a estrutura paginada, ajuste o tipo de retorno aqui
  return response.data; 
};

/**
 * Atualiza um evento existente (sem alterações).
 */
export const updateEvento = async (id: number, data: Partial<EventoApiPayload>): Promise<EventoInterface> => {
  const response = await api.put(`/eventos/${id}`, data); // Rota base
  // A resposta da atualização no backend retorna apenas o evento, sem paginação
  // Se o backend foi alterado para retornar a estrutura paginada, ajuste o tipo de retorno aqui
  return response.data; 
};

/**
 * Deleta um evento (sem alterações).
 */
export const deleteEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/eventos/${id}`); // Rota base
  return response.data;
};