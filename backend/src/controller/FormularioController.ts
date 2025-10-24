import sequelize from '../config/database';
import { Transaction } from 'sequelize';
import {
  Formulario,
  CampoFormulario,
  Evento,
  RespostaFormulario,
  DiaTrabalhoPromotora,
  EventoPromotora, 
  Promotora 
} from '../models';
import { FormularioCreationInterface } from '../interfaces/FormularioInterface';
import { CampoFormularioCreationInterface } from '../interfaces/CampoFormularioInterface';

type CampoPayload = Omit<CampoFormularioCreationInterface, 'formulario_id'> & { id?: number };
type FormularioCompletoCreation = FormularioCreationInterface & {
  campos?: Omit<CampoFormularioCreationInterface, 'formulario_id'>[];
};
type FormularioCompletoUpdate = Partial<Omit<FormularioCreationInterface, 'evento_id'>> & {
  campos?: CampoPayload[];
};


class FormularioController {

  /**
   * Cria um novo formulário e seus campos associados.
   */
  async createFormulario(data: FormularioCompletoCreation) {
    const t = await sequelize.transaction();
    try {
      const { campos, ...dadosFormulario } = data;
      const evento = await Evento.findByPk(dadosFormulario.evento_id);
      if (!evento) {
        throw new Error(`Evento com ID ${dadosFormulario.evento_id} não encontrado.`);
      }

      const novoFormulario = await Formulario.create(dadosFormulario, { transaction: t });

      if (campos && campos.length > 0) {
        const camposParaCriar = campos.map(campo => ({
          ...campo,
          formulario_id: novoFormulario.id,
        }));
        await CampoFormulario.bulkCreate(camposParaCriar, { transaction: t });
      }

      await t.commit();
      return this.findFormularioById(novoFormulario.id);

    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar formulário:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar formulário." };
    }
  }

  /**
   * Busca todos os formulários.
   */
  async findAllFormularios() {
    try {
      const formularios = await Formulario.findAll({
        order: [['titulo', 'ASC']],
      });
      return formularios;
    } catch (error: any) {
      console.error("Erro ao buscar formulários:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um formulário por ID, incluindo seus campos, as respostas
   * e um novo objeto agrupando as respostas por promotora.
   */
  async findFormularioById(id: number) {
    try {
      const formulario = await Formulario.findByPk(id, {
        include: [
          {
            model: CampoFormulario,
            as: 'campos',
            include: [{
              model: RespostaFormulario,
              as: 'respostas',
              include: [{
                model: DiaTrabalhoPromotora,
                as: 'dia_trabalho',
                attributes: ['id', 'data_trabalho'],
                include: [{
                  model: EventoPromotora,
                  as: 'alocacao',
                  attributes: ['id'],
                  include: [{
                    model: Promotora,
                    as: 'promotora',
                    attributes: ['id', 'nome']
                  }]
                }]
              }]
            }]
          }
        ],
        order: [
          [{ model: CampoFormulario, as: 'campos' }, 'id', 'ASC'],
          [{ model: CampoFormulario, as: 'campos' }, { model: RespostaFormulario, as: 'respostas' }, 'id', 'ASC']
        ]
      });

      if (!formulario) {
        return null;
      }
      
      // Objeto temporário para agrupar
      const agrupamento: {
        [promotoraId: number]: {
          promotora: { id: number; nome: string };
          dias_respondidos: {
            [data: string]: {
              dia_trabalho_id: number;
              respostas: { pergunta: string; resposta: string; campo_id: number }[];
            }
          }
        }
      } = {};

      // Tipagem para o TS entender a estrutura aninhada
      const formularioData = formulario.toJSON() as Formulario & {
        campos: (CampoFormulario & {
          respostas: (RespostaFormulario & {
            dia_trabalho: DiaTrabalhoPromotora & {
              alocacao: EventoPromotora & {
                promotora: Promotora
              }
            }
          })[]
        })[]
      };

      // Itera sobre os campos e suas respostas para construir o agrupamento
      for (const campo of formularioData.campos) {
        for (const resposta of campo.respostas) {
          
          const promotoraInfo = resposta.dia_trabalho?.alocacao?.promotora;
          const diaInfo = resposta.dia_trabalho;

          // Pula se a resposta não tiver promotora ou diária associada
          if (!promotoraInfo || !diaInfo) continue;

          const promotoraId = promotoraInfo.id;
          const dataTrabalho = new Date(diaInfo.data_trabalho).toISOString().split('T')[0];

          // Cria a entrada da promotora se não existir
          if (!agrupamento[promotoraId]) {
            agrupamento[promotoraId] = {
              promotora: promotoraInfo,
              dias_respondidos: {}
            };
          }

          // Cria a entrada da data (diária) se não existir
          if (!agrupamento[promotoraId].dias_respondidos[dataTrabalho]) {
            agrupamento[promotoraId].dias_respondidos[dataTrabalho] = {
              dia_trabalho_id: diaInfo.id,
              respostas: []
            };
          }

          // Adiciona a resposta (pergunta/resposta)
          agrupamento[promotoraId].dias_respondidos[dataTrabalho].respostas.push({
            campo_id: campo.id,
            pergunta: campo.label,
            resposta: resposta.resposta
          });
        }
      }

      // 3. Anexa o resultado agrupado ao objeto do formulário
      //    (Convertemos o objeto 'agrupamento' em um array para um JSON mais limpo)
      (formularioData as any).respostas_agrupadas_por_promotora = Object.values(agrupamento);

      return formularioData; // Retorna o formulário original + o novo campo agrupado

    } catch (error: any) {
      console.error(`Erro ao buscar formulário com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um formulário e sincroniza (cria, atualiza, deleta) seus campos.
   */
  async updateFormulario(id: number, data: FormularioCompletoUpdate) {
    // ... (Lógica de atualização mantida, sem alterações)
    const t = await sequelize.transaction();
    try {
      const { campos, ...dadosFormulario } = data;
      const formulario = await Formulario.findByPk(id, {
        include: [{ model: CampoFormulario, as: 'campos' }],
        transaction: t
      });

      if (!formulario) {
        throw new Error('Formulário não encontrado.');
      }

      await formulario.update(dadosFormulario, { transaction: t });

      if (campos) {
        await this.sincronizarCampos(formulario.id, (formulario as any).campos, campos, t);
      }

      await t.commit();
      return this.findFormularioById(id);

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar formulário com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um formulário e seus filhos (campos, respostas) de forma transacional.
   */
  async deleteFormulario(id: number) {
    // ... (Lógica de deleção mantida, sem alterações)
    const t = await sequelize.transaction();
    try {
      const formulario = await Formulario.findByPk(id, {
        include: [{ model: CampoFormulario, as: 'campos' }],
        transaction: t
      });
      
      if (!formulario) {
        throw new Error('Formulário não encontrado.');
      }

      const campos = (formulario as any).campos as CampoFormulario[];
      const campoIds = campos.map(c => c.id);

      if (campoIds.length > 0) {
        await RespostaFormulario.destroy({
          where: { campo_id: campoIds },
          transaction: t 
        });
      }

      await CampoFormulario.destroy({
        where: { formulario_id: id },
        transaction: t
      });

      await formulario.destroy({ transaction: t });

      await t.commit();
      return { message: "Formulário deletado com sucesso." };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar formulário com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Método auxiliar para sincronizar os campos de um formulário.
   */
  private async sincronizarCampos(
    formulario_id: number, 
    camposAtuais: CampoFormulario[], 
    camposNovos: CampoPayload[] = [],
    t: Transaction
  ) {
    // ... (Lógica de sincronização mantida, sem alterações)
    const camposAtuaisIds = camposAtuais.map(c => c.id);
    const camposNovosIds = camposNovos.map(c => c.id).filter(id => id) as number[];

    // 1. DELETAR
    const camposParaDeletar = camposAtuais.filter(c => !camposNovosIds.includes(c.id));
    if (camposParaDeletar.length > 0) {
      const idsParaDeletar = camposParaDeletar.map(c => c.id);
      await RespostaFormulario.destroy({ 
        where: { campo_id: idsParaDeletar }, 
        transaction: t 
      });
      await CampoFormulario.destroy({ 
        where: { id: idsParaDeletar }, 
        transaction: t 
      });
    }

    // 2. CRIAR
    const camposParaCriar = camposNovos.filter(c => !c.id);
    if (camposParaCriar.length > 0) {
      const camposParaCriarPayload = camposParaCriar.map(c => ({ 
        ...c, 
        id: undefined, 
        formulario_id 
      }));
      await CampoFormulario.bulkCreate(camposParaCriarPayload, { transaction: t });
    }

    // 3. ATUALIZAR
    const camposParaAtualizar = camposNovos.filter(c => c.id && camposAtuaisIds.includes(c.id));
    for (const campo of camposParaAtualizar) {
      const campoExistente = camposAtuais.find(c => c.id === campo.id)!;
      await campoExistente.update({
        label: campo.label,
        tipo_campo: campo.tipo_campo,
        obrigatorio: campo.obrigatorio
      }, { transaction: t });
    }
  }
}

export default new FormularioController();