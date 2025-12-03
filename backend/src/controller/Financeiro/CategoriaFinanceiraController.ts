import { Request, Response } from 'express';
import { CategoriaFinanceira } from '../../models';
import { Op } from 'sequelize';

class CategoriaFinanceiraController {

  /**
   * Cria uma nova categoria.
   */
  async create(req: Request, res: Response) {
    try {
      const { nome, descricao, ativa } = req.body;

      // Verifica duplicidade
      const existe = await CategoriaFinanceira.findOne({ where: { nome } });
      if (existe) {
        return res.status(400).json({ error: true, message: 'Já existe uma categoria com este nome.' });
      }

      const novaCategoria = await CategoriaFinanceira.create({
        nome,
        descricao,
        ativa: ativa ?? true
      });

      return res.status(201).json(novaCategoria);
    } catch (error: any) {
      console.error("Erro ao criar categoria financeira:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  /**
   * Lista todas as categorias.
   * Suporta filtro ?ativa=true
   */
  async findAll(req: Request, res: Response) {
    try {
      const { ativa } = req.query;
      const where: any = {};

      if (ativa !== undefined) {
        where.ativa = ativa === 'true';
      }

      const categorias = await CategoriaFinanceira.findAll({
        where,
        order: [['nome', 'ASC']]
      });

      return res.status(200).json(categorias);
    } catch (error: any) {
      console.error("Erro ao listar categorias:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  async findById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const categoria = await CategoriaFinanceira.findByPk(id);

      if (!categoria) {
        return res.status(404).json({ error: true, message: 'Categoria não encontrada.' });
      }

      return res.status(200).json(categoria);
    } catch (error: any) {
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const data = req.body;

      const categoria = await CategoriaFinanceira.findByPk(id);
      if (!categoria) {
        return res.status(404).json({ error: true, message: 'Categoria não encontrada.' });
      }

      await categoria.update(data);
      return res.status(200).json(categoria);

    } catch (error: any) {
      console.error("Erro ao atualizar categoria:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const deleted = await CategoriaFinanceira.destroy({ where: { id } });
      
      if (!deleted) {
        return res.status(404).json({ error: true, message: 'Categoria não encontrada.' });
      }

      return res.status(200).json({ message: 'Categoria removida com sucesso.' });
    } catch (error: any) {
      // Tratamento amigável para erro de Constraint (se já estiver em uso)
      if (error.name === 'SequelizeForeignKeyConstraintError') {
         return res.status(400).json({ error: true, message: 'Não é possível excluir esta categoria pois existem lançamentos vinculados a ela.' });
      }
      return res.status(500).json({ error: true, message: error.message });
    }
  }
}

export default new CategoriaFinanceiraController();