import { Request, Response } from 'express';
import { 
  Promotora, 
  EventoPromotora, 
  DiaTrabalhoPromotora, 
  Evento, 
  Cliente,
  AjusteDiaria,     // Novo Import
  TipoEvento,       // Novo Import
  RegistroPonto,     // Novo Import
  LancamentoFinanceiro,
  Fornecedor
} from '../../models';
import { Op } from 'sequelize';

// --- Interfaces para Tipagem (Expandidas) ---
import { PromotoraInterface } from '../../interfaces/Promotora/PromotoraInterface';
import { EventoPromotoraInterface } from '../../interfaces/Evento/EventoPromotoraInterface';
import { DiaTrabalhoPromotoraInterface } from '../../interfaces/Evento/DiaTrabalhoPromotoraInterface';
import { EventoInterface } from '../../interfaces/Evento/EventoInterface';
import { AjusteDiariaInterface } from '../../interfaces/Evento/AjusteDiariaInterface'; // Novo
import { RegistroPontoInterface } from '../../interfaces/Evento/RegistroPontoInterface'; // Novo
import { TipoEventoInterface } from '../../interfaces/Evento/TipoEventoInterface'; // Novo

// Interface local expandida para cobrir a árvore completa de dados
interface PromotoraCarregada extends PromotoraInterface {
  participacoes: (EventoPromotoraInterface & {
    diarias: (DiaTrabalhoPromotoraInterface & {
      ajustes: AjusteDiariaInterface[]; // Incluimos os ajustes dentro da diária
    })[];
    evento: EventoInterface & {
      cliente: { nome_fantasia: string };
      tipo_evento: TipoEventoInterface; // Incluimos o tipo de evento
    };
  })[];
  registros_ponto?: RegistroPontoInterface[]; // Incluimos os pontos batidos no dia
}

class DashboardController {

  /**
   * Retorna a escala detalhada do dia, incluindo financeiro consolidado e pontos batidos.
   * Rota: GET /dashboard/escala-do-dia?data=YYYY-MM-DD
   */
  async getEscalaDoDia(req: Request, res: Response) {
    try {
      const { data } = req.query;

      if (!data) {
        return res.status(400).json({ error: true, message: "A data é obrigatória." });
      }

      const dataString = String(data); // YYYY-MM-DD

      // Configuração de datas para filtrar o RegistroPonto (que usa DateTime)
      // Queremos tudo que aconteceu entre 00:00:00 e 23:59:59 daquele dia
      const inicioDia = new Date(`${dataString}T00:00:00.000`);
      const fimDia = new Date(`${dataString}T23:59:59.999`);

      const escala = await Promotora.findAll({
        attributes: ['id', 'nome', 'foto_url', 'telefone', 'instagram'], // Adicionei instagram
        include: [
          // 1. O TRABALHO (Planejado)
          {
            model: EventoPromotora,
            as: 'participacoes',
            required: true, // INNER JOIN (Só quem tem trabalho hoje)
            include: [
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                required: true, 
                where: { data_trabalho: dataString },
                attributes: ['id', 'horario_entrada', 'horario_saida', 'cache_dia', 'horas_trabalhadas'],
                include: [
                  {
                    model: AjusteDiaria, // Traz gastos extras e descontos do dia
                    as: 'ajustes',
                    attributes: ['id', 'tipo', 'valor', 'descricao']
                  }
                ]
              },
              {
                model: Evento,
                as: 'evento',
                attributes: ['id', 'codigo', 'data_inicio', 'data_fim'],
                include: [
                  { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
                  { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] } // Traz se é Blitz, Ação, etc.
                ]
              }
            ]
          },
          // 2. A EXECUÇÃO (Realidade - Ponto)
          {
            model: RegistroPonto,
            as: 'registros_ponto',
            required: false, // LEFT JOIN: Queremos listar a promotora mesmo se ela ainda não bateu o ponto
            where: {
              hora_registro: {
                [Op.between]: [inicioDia, fimDia]
              }
            },
            attributes: ['id', 'hora_registro', 'tipo_registro', 'localizacao'],
            order: [['hora_registro', 'ASC']] // Ordena do primeiro check-in ao último check-out
          }
        ],
        order: [['nome', 'ASC']]
      });

      // Cast para nossa interface completa
      const promotorasCarregadas = escala as unknown as PromotoraCarregada[];

      const resultadoFormatado = promotorasCarregadas.map(p => {
        const participacao = p.participacoes[0];
        const diaria = participacao.diarias[0];
        const evento = participacao.evento;
        const pontos = p.registros_ponto || [];

        // --- CÁLCULO FINANCEIRO EM TEMPO REAL ---
        // Valor Base
        let totalReceber = Number(diaria.cache_dia);
        
        // Processa Ajustes (Gastos vs Descontos)
        const totalExtras = diaria.ajustes
          .filter(a => a.tipo === 'gasto_extra')
          .reduce((acc, curr) => acc + Number(curr.valor), 0);

        const totalDescontos = diaria.ajustes
          .filter(a => a.tipo === 'desconto')
          .reduce((acc, curr) => acc + Number(curr.valor), 0);

        totalReceber = totalReceber + totalExtras - totalDescontos;

        return {
          promotora: {
            id: p.id,
            nome: p.nome,
            foto: p.foto_url,
            telefone: p.telefone,
            instagram: p.instagram
          },
          evento_contexto: {
            id: evento.id,
            codigo: evento.codigo,
            cliente: evento.cliente?.nome_fantasia,
            tipo: evento.tipo_evento?.nome, // Ex: "Blitz", "Degustação"
            periodo: `${new Date(evento.data_inicio).toLocaleDateString()} até ${evento.data_fim ? new Date(evento.data_fim).toLocaleDateString() : '...'}`
          },
          escala_planejada: {
            id_diaria: diaria.id,
            entrada_prevista: diaria.horario_entrada,
            saida_prevista: diaria.horario_saida,
            horas_previstas: diaria.horas_trabalhadas
          },
          financeiro_estimado: {
            cache_base: Number(diaria.cache_dia).toFixed(2),
            extras: totalExtras.toFixed(2),
            descontos: totalDescontos.toFixed(2),
            total_dia: totalReceber.toFixed(2),
            detalhe_ajustes: diaria.ajustes.map(a => ({
                tipo: a.tipo,
                valor: a.valor,
                descricao: a.descricao
            }))
          },
          execucao_ponto: pontos.map(pto => ({
            id: pto.id,
            tipo: pto.tipo_registro, // ENTRADA, SAIDA, INTERVALO...
            hora: pto.hora_registro,
            localizacao: pto.localizacao
          }))
        };
      });

      return res.json(resultadoFormatado);

    } catch (error: any) {
      console.error("Erro ao buscar escala detalhada do dia:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  /**
   * Retorna todos os lançamentos financeiros com vencimento a partir de uma data específica.
   * Útil para previsão de fluxo de caixa (Contas a Pagar/Receber futuras).
   * Rota Sugerida: GET /dashboard/financeiro-futuro?data=YYYY-MM-DD
   */
  async getLancamentosPorVencimento(req: Request, res: Response) {
    try {
      const { data } = req.query;

      if (!data) {
        return res.status(400).json({ error: true, message: "A data de início é obrigatória." });
      }

      const dataInicio = String(data); // YYYY-MM-DD

      const lancamentos = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: {
            [Op.gte]: new Date(dataInicio) // "Greater Than or Equal" (Maior ou igual)
          }
        },
        attributes: [
          'id', 
          'descricao', 
          'valor', 
          'data_vencimento', 
          'tipo',             // Pagar ou Receber
          'status',           // Pendente, Pago, etc.
          'categoria_entidade' // Cliente, Promotora, Fornecedor
        ],
        include: [
          // Traz dados do Evento se houver vínculo
          {
            model: Evento,
            as: 'evento',
            attributes: ['id', 'codigo']
          },
          // Traz dados da entidade vinculada (Polimorfismo)
          // O Sequelize preencherá apenas o campo que tiver match com o ID
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['id', 'nome_fantasia', 'razao_social']
          },
          {
            model: Promotora,
            as: 'promotora',
            attributes: ['id', 'nome'] // Ajuste conforme colunas reais de Promotora
          },
          {
            model: Fornecedor,
            as: 'fornecedor',
            attributes: ['id', 'nome']
          }
        ],
        order: [
          ['data_vencimento', 'ASC'] // Ordena do vencimento mais próximo para o mais distante
        ]
      });

      // Opcional: Formatando o retorno para facilitar o frontend
      // Isso unifica o "quem" do lançamento em um único objeto "entidade_detalhe"
      const resultadoFormatado = lancamentos.map(lanc => {
        let nomeEntidade = 'N/A';
        
        // Verifica qual entidade veio preenchida do banco
        if (lanc.cliente) nomeEntidade = lanc.cliente.nome_fantasia || 'Cliente';
        else if (lanc.promotora) nomeEntidade = lanc.promotora.nome || 'Promotora';
        else if (lanc.fornecedor) nomeEntidade = lanc.fornecedor.nome || 'Fornecedor';

        return {
          id: lanc.id,
          descricao: lanc.descricao,
          valor: lanc.valor,
          vencimento: lanc.data_vencimento,
          tipo: lanc.tipo,
          status: lanc.status,
          evento: lanc.evento ? lanc.evento.codigo : null,
          entidade: {
            tipo: lanc.categoria_entidade,
            nome: nomeEntidade
          }
        };
      });

      return res.json(resultadoFormatado);

    } catch (error: any) {
      console.error("Erro ao buscar lançamentos financeiros:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  /**
   * Retorna APENAS os lançamentos que vencem na data exata informada.
   * Rota: GET /dashboard/financeiro-dia?data=YYYY-MM-DD
   */
  async getLancamentosDoDia(req: Request, res: Response) {
    try {
      const { data } = req.query;

      if (!data) {
        return res.status(400).json({ error: true, message: "A data é obrigatória." });
      }

      const dataString = String(data);
      // Cria o intervalo do dia inteiro
      const inicioDia = new Date(`${dataString}T00:00:00.000`);
      const fimDia = new Date(`${dataString}T23:59:59.999`);

      const lancamentos = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: {
            [Op.between]: [inicioDia, fimDia] // <--- AQUI ESTÁ A MÁGICA (Somente este dia)
          }
        },
        attributes: [
          'id', 'descricao', 'valor', 'data_vencimento', 'tipo', 'status', 'categoria_entidade'
        ],
        include: [
          { model: Evento, as: 'evento', attributes: ['id', 'codigo'] },
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia', 'razao_social'] },
          { model: Promotora, as: 'promotora', attributes: ['id', 'nome'] },
          { model: Fornecedor, as: 'fornecedor', attributes: ['id', 'nome'] }
        ],
        order: [['valor', 'DESC']] // Ordena por maior valor
      });

      // Formatação igual à anterior
      const resultadoFormatado = lancamentos.map(lanc => {
        let nomeEntidade = 'N/A';
        const item = lanc as any;
        const c = item.cliente;
        const p = item.promotora;
        const f = item.fornecedor;

        if (c) nomeEntidade = c.nome_fantasia || c.razao_social;
        else if (p) nomeEntidade = p.nome;
        else if (f) nomeEntidade = f.nome_fantasia;

        return {
          id: lanc.id,
          descricao: lanc.descricao,
          valor: lanc.valor,
          vencimento: lanc.data_vencimento,
          tipo: lanc.tipo,
          status: lanc.status,
          evento: item.evento ? item.evento.codigo : null,
          entidade: { tipo: lanc.categoria_entidade, nome: nomeEntidade }
        };
      });

      return res.json(resultadoFormatado);

    } catch (error: any) {
      console.error("Erro ao buscar financeiro do dia:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }
}

export default new DashboardController();