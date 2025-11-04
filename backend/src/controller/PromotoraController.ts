import sequelize from '../config/database';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Promotora, Endereco, Experiencia, PromotoraExperiencia, Avaliacao } from '../models';
import { PromotoraCreationInterface } from '../interfaces/PromotoraInterface';
import { EnderecoCreationInterface } from '../interfaces/EnderecoInterface';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Tipo para os dados de entrada, incluindo endereço e um array opcional de experiências
type ExperienciaPayload = {
  experiencia_id: number;
  tempo_em_meses: number;
};

type PromotoraCompletaCreation = PromotoraCreationInterface & {
  endereco: EnderecoCreationInterface;
  experiencias?: ExperienciaPayload[];
};

class PromotoraController {

  /**
   * Cria uma nova promotora, seu endereço e associa suas experiências.
   */
  async createPromotora(data: PromotoraCompletaCreation) {
    const t = await sequelize.transaction();
    try {
      const { endereco, experiencias, senha, ...dadosPromotora } = data;

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(senha!, salt);

      // 1. Cria o endereço
      const novoEndereco = await Endereco.create(endereco, { transaction: t });

      // 2. Cria a promotora
      const novaPromotora = await Promotora.create({
        ...dadosPromotora,
        senha: hashedPassword,
        endereco_id: novoEndereco.id,
      }, { transaction: t });

      // 3. Associa as experiências, se houver
      if (experiencias && experiencias.length > 0) {
        const experienciasParaAssociar = experiencias.map(exp => ({
          promotora_id: novaPromotora.id,
          experiencia_id: exp.experiencia_id,
          tempo_em_meses: exp.tempo_em_meses,
        }));
        await PromotoraExperiencia.bulkCreate(experienciasParaAssociar, { transaction: t });
      }

      await t.commit();
      return this.findPromotoraById(novaPromotora.id);
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar promotora:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todas as promotoras.
   */
  async findAllPromotoras() {
    try {
      const promotoras = await Promotora.findAll({
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Experiencia, as: 'experiencias', through: { attributes: ['tempo_em_meses'] } }
        ],
        order: [['nome', 'ASC']],
      });
      return promotoras;
    } catch (error: any) {
      console.error("Erro ao buscar promotoras:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca uma promotora por ID.
   */
  async findPromotoraById(id: number) {
    try {
      const promotora = await Promotora.findByPk(id, {
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
          {
            model: Experiencia,
            as: 'experiencias',
            through: { attributes: ['tempo_em_meses'] } // Inclui o campo extra da tabela de junção
          }
        ],
      });
      return promotora;
    } catch (error: any) {
      console.error(`Erro ao buscar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza uma promotora, seu endereço e suas experiências.
   */
  async updatePromotora(id: number, data: Partial<PromotoraCompletaCreation>) {
    const t = await sequelize.transaction();
    try {
      
      if (data.senha) {
        const salt = await bcrypt.genSalt(10);
        data.senha = await bcrypt.hash(data.senha, salt);
      }

      const promotora = await Promotora.findByPk(id);
      if (!promotora) throw new Error('Promotora não encontrada.');

      const { endereco, experiencias, ...dadosPromotora } = data;

      // 1. Atualiza endereço se informado
      if (endereco) {
        await Endereco.update(endereco, { where: { id: promotora.endereco_id }, transaction: t });
      }

      // 2. Atualiza dados da promotora
      await promotora.update(dadosPromotora, { transaction: t });

      // 3. Sincroniza as experiências (remove as antigas e adiciona as novas)
      if (experiencias) {
        await PromotoraExperiencia.destroy({ where: { promotora_id: id }, transaction: t });
        const experienciasParaAssociar = experiencias.map(exp => ({
          promotora_id: id,
          experiencia_id: exp.experiencia_id,
          tempo_em_meses: exp.tempo_em_meses,
        }));
        await PromotoraExperiencia.bulkCreate(experienciasParaAssociar, { transaction: t });
      }

      await t.commit();
      return this.findPromotoraById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta uma promotora, seu endereço e associações.
   */
  async deletePromotora(id: number) {
    const t = await sequelize.transaction();
    try {
      const promotora = await Promotora.findByPk(id);
      if (!promotora) throw new Error('Promotora não encontrada.');

      const enderecoId = promotora.endereco_id;

      // As associações em 'promotora_experiencia' serão deletadas em cascata (ON DELETE CASCADE)
      await promotora.destroy({ transaction: t });
      await Endereco.destroy({ where: { id: enderecoId }, transaction: t });

      await t.commit();
      return { message: "Promotora e dados associados deletados com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async loginPromotora(username: string, senhaNaoCriptografada: string) {
    try {
      const promotora = await Promotora.findOne({ where: { username } });
      if (!promotora) {
        return { error: true, message: 'Credenciais inválidas.' };
      }

      const senhaValida = await bcrypt.compare(senhaNaoCriptografada, promotora.senha);
      if (!senhaValida) {
        return { error: true, message: 'Credenciais inválidas.' };
      }

      // O payload do token pode ser diferente do de usuário, se necessário
      const payload = { id: promotora.id, nome: promotora.nome, tipo: 'promotora' };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

      const { senha, ...promotoraSemSenha } = promotora.get({ plain: true });
      return { promotora: promotoraSemSenha, token };

    } catch (error: any) {
      console.error("Erro no login da promotora:", error);
      return { error: true, message: error.message };
    }
  }
}

export default new PromotoraController();