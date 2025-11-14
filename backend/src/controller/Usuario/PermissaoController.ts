import { Permissao } from '../../models'; // Importa o model Permissao a partir do index.ts

class PermissaoController {

  /**
   * Busca todas as permissões cadastradas no sistema.
   * @returns Um array com todas as permissões.
   */
  async findAllPermissoes() {
    try {
      // Ordena as permissões por ordem alfabética da ação para uma exibição mais organizada
      const permissoes = await Permissao.findAll({
        order: [['acao', 'ASC']],
      });
      return permissoes;
    } catch (error: any) {
      console.error("Erro ao buscar permissões:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar permissões." };
    }
  }

  // Nota: Geralmente, não criamos métodos de create, update ou delete para permissões
  // via API, pois elas representam a lógica fixa do código. Elas costumam ser
  // gerenciadas através de um processo de "seeding" (semeadura) no banco de dados,
  // garantindo que apenas as permissões que a aplicação realmente entende existam.
}

export default new PermissaoController();