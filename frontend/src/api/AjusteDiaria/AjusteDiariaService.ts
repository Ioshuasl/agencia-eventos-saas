import api from "../api";
// Presumindo que você tenha esses tipos. Se não, podemos criá-los.
import type { AjusteDiariaInterface, AjusteDiariaCreationData } from "@/types/AjusteDiaria/AjusteDiariaInterface";

/**
 * Cria um novo ajuste (gasto ou desconto) para uma diária de trabalho.
 * Rota: POST /api/ajustes-diaria/dia/:dia_trabalho_id
 *
 *
 * @param dia_trabalho_id O ID da diária que receberá o ajuste.
 * @param data O payload do ajuste (tipo, descricao, valor).
 *
 */
export const createAjuste = async (
  dia_trabalho_id: number,
  data: AjusteDiariaCreationData
): Promise<AjusteDiariaInterface> => {
  const response = await api.post(`/ajustes-diaria/dia/${dia_trabalho_id}`, data);
  return response.data;
};

/**
 * Busca todos os ajustes (gastos/descontos) de uma diária de trabalho específica.
 * A promotora logada deve ser a "dona" da diária.
 * Rota: GET /api/ajustes-diaria/dia/:dia_trabalho_id
 *
 *
 * @param dia_trabalho_id O ID da diária de trabalho.
 */
export const getAjustesByDia = async (
  dia_trabalho_id: number
): Promise<AjusteDiariaInterface[]> => {
  const response = await api.get(`/ajustes-diaria/dia/${dia_trabalho_id}`);
  return response.data;
};

/**
 * Deleta um ajuste específico (gasto ou desconto).
 * A promotora logada deve ser a "dona" do ajuste.
 * Rota: DELETE /api/ajustes-diaria/:ajuste_id
 *
 *
 * @param ajuste_id O ID do ajuste a ser deletado.
 */
export const deleteAjuste = async (
  ajuste_id: number
): Promise<{ message: string }> => {
  const response = await api.delete(`/ajustes-diaria/${ajuste_id}`);
  return response.data;
};