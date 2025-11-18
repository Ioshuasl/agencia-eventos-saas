import { Sequencia } from '../../models';
import { SequenciaInterface } from '../../interfaces/Sequencia/SequenciaInterface'; // (Ajuste o caminho da interface)

// Tipo para o retorno de erro, seguindo o padrão do EventoController
type ErrorResponse = {
  error: true;
  message: string;
}

class SequenciaController {

  /**
   * Lista todas as sequências.
   * (Padrão: findAllEventos)
   */
  async findAllSequencias(): Promise<Sequencia[] | ErrorResponse> {
    try {
      const sequencias = await Sequencia.findAll({
        order: [['nome', 'ASC']]
      });
      return sequencias;
    } catch (error: any) {
      console.error("Erro ao buscar sequências:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca uma sequência específica pelo nome (PK).
   * (Padrão: findEventoById)
   */
  async findSequenciaByNome(nome: string): Promise<Sequencia | null | ErrorResponse> {
    try {
      // Padrão do EventoController: findByPk retorna dados ou null.
      // A rota (Routes) é quem decide se null vira 404.
      const sequencia = await Sequencia.findByPk(nome);
      return sequencia; 
    } catch (error: any) {
      console.error(`Erro ao buscar sequência '${nome}':`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Cria uma nova sequência.
   * (Padrão: createEvento)
   */
  async createSequencia(data: SequenciaInterface): Promise<Sequencia | ErrorResponse> {
    try {
      const novaSequencia = await Sequencia.create(data);
      return novaSequencia;
    } catch (error: any) {
      // Padrão do EventoController: erros (incluindo unique constraint)
      // são capturados e retornados como um objeto de erro genérico.
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { 
          error: true, 
          message: `A sequência com nome '${data.nome}' já existe.`
        };
      }
      console.error("Erro ao criar sequência:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza o 'proximo_valor' de uma sequência.
   * (Padrão: updateEvento)
   */
  async updateSequencia(nome: string, data: Pick<SequenciaInterface, 'proximo_valor'>): Promise<Sequencia | ErrorResponse> {
    try {
      // Padrão do EventoController: buscar primeiro e retornar erro se não achar.
      const sequencia = await Sequencia.findByPk(nome);
      if (!sequencia) {
        return { 
          error: true, 
          message: 'Sequência não encontrada.'
        };
      }

      await sequencia.update({ proximo_valor: data.proximo_valor });
      return sequencia;
    } catch (error: any) {
      console.error(`Erro ao atualizar sequência '${nome}':`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta uma sequência.
   * (Padrão: deleteEvento)
   */
  async deleteSequencia(nome: string): Promise<{ message: string } | ErrorResponse> {
    try {
      // Proteção específica deste controller
      if (nome === 'evento') {
        return { 
          error: true, 
          message: "A sequência 'evento' é protegida e não pode ser deletada."
        };
      }
      
      // Padrão do EventoController: buscar primeiro e retornar erro se não achar.
      const sequencia = await Sequencia.findByPk(nome);
      if (!sequencia) {
        return { 
          error: true, 
          message: 'Sequência não encontrada.'
        };
      }

      await sequencia.destroy();
      
      // Retorna a mesma estrutura de mensagem de sucesso do deleteEvento
      return { message: "Sequência deletada com sucesso." }; 

    } catch (error: any) {
      console.error(`Erro ao deletar sequência '${nome}':`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

// Exporta a instância, igual ao EventoController
export default new SequenciaController();