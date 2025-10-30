import sequelize from '../config/database';
import { Transaction } from 'sequelize';
import {
  Evento,
  Cliente,
  Promotora,
  Fornecedor,
  EventoPromotora,
  DiaTrabalhoPromotora,
  RespostaFormulario,
  EventoFornecedor,
  RegistroPonto,
  ItemEvento,
  Usuario,
  EventoFoto,
  Formulario,
  CampoFormulario,
  AjusteDiaria,
  LancamentoFinanceiro
} from '../models';
import { EventoCreationInterface } from '../interfaces/EventoInterface';
import { ItemEventoCreationInterface } from '../interfaces/ItemEventoInterface';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';
import { TipoCampoEnum } from '../enum/TipoCampoEnum';
import { Op } from 'sequelize';

// Tipo auxiliar para informações de paginação
type PaginationInfo = {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

type DadosDiaria = {
  id?: number;
  data_trabalho: Date;
  cache_dia: number; 
  horario_entrada?: Date | null;
  horario_saida?: Date | null;
  horas_trabalhadas?: number | null;
};

type AssociacaoPromotora = {
  promotora_id: number;
  diarias: DadosDiaria[];
};

type AssociacaoFornecedor = {
  fornecedor_id: number;
  valor: number;
  data_previsao_pagamento?: Date | null; 
};

type CampoFormularioPayload = {
  id?: number;
  label: string;
  tipo_campo: TipoCampoEnum;
  obrigatorio?: boolean;
};

type FormularioPayload = {
  id?: number;
  titulo: string;
  descricao?: string | null;
  campos: CampoFormularioPayload[];
};

type EventoCompletoCreation = EventoCreationInterface & {
  itens?: Omit<ItemEventoCreationInterface, 'evento_id'>[];
  promotoras?: AssociacaoPromotora[];
  fornecedores?: AssociacaoFornecedor[];
  formularios?: FormularioPayload[];
};

class EventoController {

  /**
   * Cria um novo Evento completo.
   */
  async createEvento(data: EventoCompletoCreation) {
    // Destruturação atualizada para incluir 'formularios'
    const { itens, promotoras, fornecedores, formularios, ...dadosEvento } = data;

    // 1. Verificações (Cliente/Usuário)
    try {
      const cliente = await Cliente.findByPk(dadosEvento.cliente_id);
      if (!cliente) return { error: true, message: `Cliente com ID ${dadosEvento.cliente_id} não encontrado.` };
      const usuario = await Usuario.findByPk(dadosEvento.usuario_id);
      if (!usuario) return { error: true, message: `Usuário com ID ${dadosEvento.usuario_id} não encontrado.` };
    } catch (error: any) {
      return { error: true, message: "Erro ao verificar cliente/usuário: " + error.message };
    }

    const t = await sequelize.transaction();
    try {
      // 2. Status Padrão
      if (!dadosEvento.status) {
        dadosEvento.status = EventoStatusEnum.Orcamento;
      }

      // 3. Cria o Evento
      const novoEvento = await Evento.create(dadosEvento, { transaction: t });

      // 4. Cria Itens
      if (itens && itens.length > 0) {
        const itensParaCriar = itens.map(item => ({ ...item, evento_id: novoEvento.id }));
        await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
      }

      // 5. Cria Alocações de Promotoras e Diárias (Refatorado - sem ajustes)
      if (promotoras && promotoras.length > 0) {
        for (const p of promotoras) {
          const alocacao = await EventoPromotora.create({
            evento_id: novoEvento.id,
            promotora_id: p.promotora_id
          }, { transaction: t });

          if (p.diarias && p.diarias.length > 0) {
            // Mapeia explicitamente apenas os campos válidos do model DiaTrabalhoPromotora
            const diariasParaCriar = p.diarias.map(dia => ({
              data_trabalho: dia.data_trabalho,
              cache_dia: dia.cache_dia,
              horario_entrada: dia.horario_entrada || null,
              horario_saida: dia.horario_saida || null,
              horas_trabalhadas: dia.horas_trabalhadas || null,
              evento_promotora_id: alocacao.id
            }));
            await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
          }
        }
      }

      // 6. Cria Associações de Fornecedores
      if (fornecedores && fornecedores.length > 0) {
        const fornecedoresParaCriar = fornecedores.map(f => ({ ...f, evento_id: novoEvento.id }));
        await EventoFornecedor.bulkCreate(fornecedoresParaCriar, { transaction: t });
      }

      // 7. Cria Formulários e Campos
      if (formularios && formularios.length > 0) {
        for (const f of formularios) {
          // 7.1. Cria o cabeçalho do Formulário
          const novoFormulario = await Formulario.create({
            titulo: f.titulo,
            descricao: f.descricao,
            evento_id: novoEvento.id // Associa ao evento
          }, { transaction: t });

          // 7.2. Prepara e cria os Campos
          if (f.campos && f.campos.length > 0) {
            const camposParaCriar = f.campos.map(campo => ({
              ...campo,
              formulario_id: novoFormulario.id // Associa ao formulário
            }));
            await CampoFormulario.bulkCreate(camposParaCriar, { transaction: t });
          }
        }
      }

      await t.commit();
      // Retorna o evento completo recém-criado, incluindo todos os aninhamentos
      return this.findEventoById(novoEvento.id); 
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar evento/orçamento:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAllEventos(filtros: any = {}) {
    try {
      const where: any = {};
      if (filtros.status) {
        where.status = filtros.status;
      }
      const eventos = await Evento.findAll({
        where,
        include: [{ model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] }],
      });
      return eventos;
    } catch (error: any)
    {
      console.error("Erro ao buscar eventos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
  async findAllOrcamentos() {
    try {
      const eventos = await Evento.findAll({
        where: { status: EventoStatusEnum.Orcamento },
        include: [{ model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] }],
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar orçamentos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um evento por ID com todos os detalhes aninhados.
   */
  async findEventoById(id: number, page: number = 1, pageSize: number = 10) { // <-- Parâmetros adicionados
    try {
      const currentPage = Math.max(1, page);
      const limit = Math.max(1, pageSize);
      const offset = (currentPage - 1) * limit;

      // Conta o total de fotos separadamente
      const totalFotos = await EventoFoto.count({
        where: { evento_id: id }
      });
      const totalPages = Math.ceil(totalFotos / limit);

      const evento = await Evento.findByPk(id, {
        include: [
          { model: Cliente, as: 'cliente' },
          { model: Usuario, as: 'usuario', attributes: { exclude: ['senha'] } },
          { model: ItemEvento, as: 'itens' },
          { model: RegistroPonto, as: 'registros_ponto' },
          {
            model: EventoFoto,
            as: 'fotos',
            include: [{ model: Promotora, as: 'promotora', attributes: ['id', 'nome'] }],
            limit: limit,   
            offset: offset, 
            separate: true,
            order: [['data_upload', 'DESC']] 
          } as any, 
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            include: [
              { model: Promotora, as: 'promotora', attributes: { exclude: ['senha'] } },
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [
                  {
                    model: RespostaFormulario,
                    as: 'respostas_formulario',
                    include: [{ model: CampoFormulario, as: 'campo', attributes: ['id', 'label', 'tipo_campo'] }]
                  },
                  {
                    model: AjusteDiaria,
                    as: 'ajustes'
                  }
                ]
              }
            ]
          },
          {
            model: EventoFornecedor,
            as: 'detalhesFornecedores',
            include: [{ model: Fornecedor, as: 'fornecedor' }]
          },
          {
            model: Formulario,
            as: 'formularios',
            include: [{
              model: CampoFormulario,
              as: 'campos'
            }]
          }
        ],
        order: [ // Ordem principal (sem 'fotos')
          [{ model: ItemEvento, as: 'itens' }, 'id', 'ASC'],
          // Mantida a ordem original dos campos de formulário
          [{ model: Formulario, as: 'formularios' }, { model: CampoFormulario, as: 'campos' }, 'id', 'ASC']
          // Remover a linha abaixo que ordenava fotos na query principal
          // [{ model: EventoFoto, as: 'fotos' }, 'id', 'ASC'],
        ]
      });

      // --- Estrutura de Retorno Atualizada ---
      if (!evento) {
          return null; // Mantém o retorno original se não encontrar
      }

      const eventoData = evento.toJSON();
      const fotoPagination: PaginationInfo = {
          totalItems: totalFotos,
          totalPages: totalPages,
          currentPage: currentPage,
          pageSize: limit
      };

      // Retorna o objeto com evento e informações de paginação
      return {
          evento: eventoData,
          fotoPagination: fotoPagination
      };
      // --- Fim da Estrutura de Retorno ---

    } catch (error: any) {
      console.error(`Erro ao buscar evento com ID ${id}:`, error);
      // Mantém o retorno de erro original
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  } // Fim de findEventoById

  /**
   * Atualiza um evento e sincroniza todos os seus filhos.
   */
  async updateEvento(id: number, data: Partial<EventoCompletoCreation>) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id);
      if (!evento) throw new Error('Evento não encontrado.');

      const { itens, promotoras, fornecedores, formularios, ...dadosEvento } = data;

      // 1. Atualiza dados do Evento
      await evento.update(dadosEvento, { transaction: t });

      // 2. Sincroniza Itens
      if (itens) {
        await ItemEvento.destroy({ where: { evento_id: id }, transaction: t });
        if (itens.length > 0) {
          const itensParaCriar = itens.map(item => ({ ...item, id: undefined, evento_id: id }));
          await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
        }
      }

      // 3. Sincroniza Promotoras e Diárias
      if (promotoras) {
        // A função auxiliar 'sincronizarPromotoras' foi atualizada abaixo
        await this.sincronizarPromotoras(id, promotoras, t);
      }
      
      // 4. Sincroniza Formulários
      if (formularios) {
        await this.sincronizarFormularios(id, formularios, t);
      }

      //5. Sincroniza Fornecedores
      if (fornecedores) {
        await this.sincronizarFornecedores(id, fornecedores, t);
      }

      await t.commit();
      return this.findEventoById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Método auxiliar para sincronizar promotoras e diárias (lógica de diff).
   */
  private async sincronizarPromotoras(evento_id: number, novasPromotoras: AssociacaoPromotora[], t: Transaction) {
    const alocacoesAtuais = await EventoPromotora.findAll({
      where: { evento_id },
      include: [{ model: DiaTrabalhoPromotora, as: 'diarias' }],
      transaction: t
    }) as (EventoPromotora & { diarias: DiaTrabalhoPromotora[] })[];
    
    const promotorasAtuaisIds = alocacoesAtuais.map(a => a.promotora_id);
    const promotorasNovasIds = novasPromotoras.map(p => p.promotora_id);

    // 2. DELETAR
    for (const alocacao of alocacoesAtuais.filter(a => !promotorasNovasIds.includes(a.promotora_id))) {
      const diariaIds = alocacao.diarias.map(d => d.id);
      if (diariaIds.length > 0) {
        // Deleta os "netos" (Respostas e Ajustes)
        await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
        await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t }); 
      }
      // Deleta os "filhos" (Diárias)
      await DiaTrabalhoPromotora.destroy({ where: { evento_promotora_id: alocacao.id }, transaction: t });
      // Deleta o "pai" (Alocação)
      await alocacao.destroy({ transaction: t });
    }

    // 3. CRIAR
    for (const p of novasPromotoras.filter(p => !promotorasAtuaisIds.includes(p.promotora_id))) {
      const novaAlocacao = await EventoPromotora.create({ evento_id, promotora_id: p.promotora_id }, { transaction: t });
      if (p.diarias && p.diarias.length > 0) {
        // Mapeia explicitamente apenas os campos válidos
        const diariasParaCriar = p.diarias.map(dia => ({
          data_trabalho: dia.data_trabalho,
          cache_dia: dia.cache_dia,
          horario_entrada: dia.horario_entrada || null,
          horario_saida: dia.horario_saida || null,
          horas_trabalhadas: dia.horas_trabalhadas || null,
          evento_promotora_id: novaAlocacao.id
        }));
        await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
      }
    }

    // 4. ATUALIZAR
    for (const p of novasPromotoras.filter(p => promotorasAtuaisIds.includes(p.promotora_id))) {
      const alocacaoExistente = alocacoesAtuais.find(a => a.promotora_id === p.promotora_id)!;
      const diariasAtuaisMap = new Map(alocacaoExistente.diarias.map(d => [new Date(d.data_trabalho).toISOString().split('T')[0], d]));
      const diariasNovasMap = new Map(p.diarias.map(d => [new Date(d.data_trabalho).toISOString().split('T')[0], d]));

      for (const [dataStr, diariaAtual] of diariasAtuaisMap.entries()) {
        if (!diariasNovasMap.has(dataStr)) {
          // Deleta filhos (Respostas e Ajustes)
          await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaAtual.id }, transaction: t });
          await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaAtual.id }, transaction: t }); 
          await diariaAtual.destroy({ transaction: t });
        }
      }
      
      // 4b. Criar / Atualizar Diárias
      for (const [dataStr, diariaNova] of diariasNovasMap.entries()) {
        const diariaExistente = diariasAtuaisMap.get(dataStr);
        if (!diariaExistente) {
          // Criar (apenas campos válidos)
          await DiaTrabalhoPromotora.create({
            data_trabalho: diariaNova.data_trabalho,
            cache_dia: diariaNova.cache_dia,
            horario_entrada: diariaNova.horario_entrada || null,
            horario_saida: diariaNova.horario_saida || null,
            horas_trabalhadas: diariaNova.horas_trabalhadas || null,
            evento_promotora_id: alocacaoExistente.id
          }, { transaction: t });
        } else {
          // Atualizar (apenas campos válidos)
          await diariaExistente.update({
            cache_dia: diariaNova.cache_dia,
            horario_entrada: diariaNova.horario_entrada || null,
            horario_saida: diariaNova.horario_saida || null,
            horas_trabalhadas: diariaNova.horas_trabalhadas || null
            // REMOVIDO: Todos os campos de gasto/desconto
          }, { transaction: t });
        }
      }
    }
  }

  // ... (sincronizarFormularios mantido) ...
  private async sincronizarFormularios(evento_id: number, novosFormularios: FormularioPayload[], t: Transaction) {
    const formulariosAtuais = await Formulario.findAll({
      where: { evento_id },
      include: [{ model: CampoFormulario, as: 'campos' }],
      transaction: t
    });
    
    const formulariosAtuaisIds = formulariosAtuais.map(f => f.id);
    const formulariosNovosIds = novosFormularios.map(f => f.id).filter(id => id) as number[];

    // 2. DELETAR Formulários
    const formulariosParaDeletar = formulariosAtuais.filter(f => !formulariosNovosIds.includes(f.id));
    for (const form of formulariosParaDeletar) {
      await CampoFormulario.destroy({ where: { formulario_id: form.id }, transaction: t });
      await form.destroy({ transaction: t });
    }

    // 3. CRIAR Formulários
    const formulariosParaCriar = novosFormularios.filter(f => !f.id);
    for (const form of formulariosParaCriar) {
      const novoFormulario = await Formulario.create({
        titulo: form.titulo,
        descricao: form.descricao,
        evento_id: evento_id
      }, { transaction: t });
      
      if (form.campos && form.campos.length > 0) {
        const camposParaCriar = form.campos.map(c => ({ ...c, id: undefined, formulario_id: novoFormulario.id }));
        await CampoFormulario.bulkCreate(camposParaCriar, { transaction: t });
      }
    }

    // 4. ATUALIZAR Formulários (e sincronizar seus campos)
    const formulariosParaAtualizar = novosFormularios.filter(f => f.id && formulariosAtuaisIds.includes(f.id));
    for (const form of formulariosParaAtualizar) {
      const formularioExistente = formulariosAtuais.find(f => f.id === form.id)!;
      await formularioExistente.update({
        titulo: form.titulo,
        descricao: form.descricao
      }, { transaction: t });

      const camposAtuais = (formularioExistente as any).campos as CampoFormulario[];
      const camposAtuaisIds = camposAtuais.map(c => c.id);
      const camposNovosIds = form.campos.map(c => c.id).filter(id => id) as number[];

      const camposParaDeletarIds = camposAtuaisIds.filter(id => !camposNovosIds.includes(id));
      if (camposParaDeletarIds.length > 0) {
        await CampoFormulario.destroy({ where: { id: camposParaDeletarIds }, transaction: t });
      }

      const camposParaCriar = form.campos.filter(c => !c.id);
      if (camposParaCriar.length > 0) {
        const camposParaCriarPayload = camposParaCriar.map(c => ({ ...c, id: undefined, formulario_id: formularioExistente.id }));
        await CampoFormulario.bulkCreate(camposParaCriarPayload, { transaction: t });
      }
      
      const camposParaAtualizar = form.campos.filter(c => c.id && camposAtuaisIds.includes(c.id));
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

  private async sincronizarFornecedores(
    evento_id: number, 
    novosFornecedores: AssociacaoFornecedor[], 
    t: Transaction
  ) {
    try {
      // 1. Destrói todas as associações de fornecedores existentes
      await EventoFornecedor.destroy({
        where: { evento_id: evento_id },
        transaction: t
      });

      // 2. Recria as associações com os novos dados
      if (novosFornecedores && novosFornecedores.length > 0) {
        
        // Mapeia os dados atualizados
        const fornecedoresParaCriar = novosFornecedores.map(f => ({
          fornecedor_id: f.fornecedor_id,
          valor: f.valor,
          data_previsao_pagamento: f.data_previsao_pagamento || null,
          evento_id: evento_id
        }));
        
        await EventoFornecedor.bulkCreate(fornecedoresParaCriar, { 
          transaction: t 
        });
      }
    } catch (error: any) {
      console.error(`Erro ao sincronizar fornecedores para o evento ${evento_id}:`, error);
      // Propaga o erro (ex: violação da nova UNIQUE constraint)
      throw new Error(`Falha ao sincronizar fornecedores: ${error.message}`);
    }
  }

  /**
   * Deleta um evento.
   */
  async deleteEvento(id: number) {
    const t = await sequelize.transaction(); // Inicia a transação
    try {
      // 1. Verifica se o evento existe
      const evento = await Evento.findByPk(id, { transaction: t });
      if (!evento) {
        throw new Error('Evento não encontrado.');
      }

      // 2. Coleta IDs dos filhos diretos e indiretos
      const alocacoes = await EventoPromotora.findAll({ where: { evento_id: id }, attributes: ['id'], transaction: t });
      const alocacaoIds = alocacoes.map(a => a.id);

      const diarias = await DiaTrabalhoPromotora.findAll({ where: { evento_promotora_id: alocacaoIds }, attributes: ['id'], transaction: t });
      const diariaIds = diarias.map(d => d.id);

      const formularios = await Formulario.findAll({ where: { evento_id: id }, attributes: ['id'], transaction: t });
      const formularioIds = formularios.map(f => f.id);

      const campos = await CampoFormulario.findAll({ where: { formulario_id: formularioIds }, attributes: ['id'], transaction: t });
      const campoIds = campos.map(c => c.id); // Embora RespostaFormulario não dependa mais daqui diretamente

      // 3. Deleta em ordem reversa (netos -> filhos -> pai)

      // 3a. Netos da Promotora (Respostas e Ajustes)
      if (diariaIds.length > 0) {
        await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
        await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
      }

      // 3b. Filhos da Promotora (Diárias)
      if (alocacaoIds.length > 0) {
        await DiaTrabalhoPromotora.destroy({ where: { evento_promotora_id: alocacaoIds }, transaction: t });
      }
      
      // 3c. Filhos do Evento (Alocações)
      await EventoPromotora.destroy({ where: { evento_id: id }, transaction: t });

      // 3d. Filhos dos Formulários (Campos)
      //    (Não precisamos deletar Respostas aqui pois já foram deletadas via Diária)
      if (formularioIds.length > 0) {
        await CampoFormulario.destroy({ where: { formulario_id: formularioIds }, transaction: t });
      }

      // 3e. Filhos do Evento (Formulários)
      await Formulario.destroy({ where: { evento_id: id }, transaction: t }); // <-- A causa direta do seu erro

      // 3f. Outros Filhos Diretos do Evento
      await ItemEvento.destroy({ where: { evento_id: id }, transaction: t });
      await EventoFornecedor.destroy({ where: { evento_id: id }, transaction: t });
      await RegistroPonto.destroy({ where: { evento_id: id }, transaction: t });
      await EventoFoto.destroy({ where: { evento_id: id }, transaction: t });
      await LancamentoFinanceiro.destroy({ where: { evento_id: id }, transaction: t }); 

      // 4. Finalmente, deleta o Evento
      await evento.destroy({ transaction: t }); // Usa a instância já encontrada

      await t.commit(); // Confirma todas as exclusões
      return { message: "Evento e todos os dados associados deletados com sucesso." };

    } catch (error: any) {
      await t.rollback(); // Desfaz tudo se qualquer exclusão falhar
      console.error(`Erro ao deletar evento com ID ${id}:`, error);
      // Retorna o erro original do banco se for uma ForeignKeyConstraintError
      const errorMessage = error.name === 'SequelizeForeignKeyConstraintError' ? error.message : "Erro desconhecido.";
      return { error: true, message: errorMessage };
    }
  }
}

export default new EventoController();