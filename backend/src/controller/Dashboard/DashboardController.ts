import { Request, Response } from 'express';
import { 
  Promotora, 
  EventoPromotora, 
  DiaTrabalhoPromotora, 
  Evento, 
  Cliente,
  AjusteDiaria,     
  TipoEvento,       
  RegistroPonto,     
  LancamentoFinanceiro,
  Fornecedor
} from '../../models';
import { Op } from 'sequelize';

import { PromotoraInterface } from '../../interfaces/Promotora/PromotoraInterface';
import { EventoPromotoraInterface } from '../../interfaces/Evento/EventoPromotoraInterface';
import { DiaTrabalhoPromotoraInterface } from '../../interfaces/Evento/DiaTrabalhoPromotoraInterface';
import { EventoInterface } from '../../interfaces/Evento/EventoInterface';
import { AjusteDiariaInterface } from '../../interfaces/Evento/AjusteDiariaInterface'; 
import { RegistroPontoInterface } from '../../interfaces/Evento/RegistroPontoInterface'; 
import { TipoEventoInterface } from '../../interfaces/Evento/TipoEventoInterface'; 

// Interface local para tipagem do retorno complexo do Sequelize
interface PromotoraCarregada extends PromotoraInterface {
  participacoes: (EventoPromotoraInterface & {
    diarias: (DiaTrabalhoPromotoraInterface & {
      // Ajustes agora incluem comprovante_url
      ajustes: (AjusteDiariaInterface & { comprovante_url?: string | null })[]; 
      horario_inicio_previsto: string;
      horario_fim_previsto: string;
      permite_intervalo: boolean;
      tempo_intervalo_minutos: number | null;
    })[];
    evento: EventoInterface & {
      cliente: { nome_fantasia: string };
      tipo_evento: TipoEventoInterface; 
    };
  })[];
  // Registros agora incluem foto_url
  registros_ponto?: (RegistroPontoInterface & { foto_url?: string | null })[]; 
}

class DashboardController {

  /**
   * Retorna a escala detalhada do dia.
   * Rota: GET /dashboard/escala-do-dia?data=YYYY-MM-DD
   */
  async getEscalaDoDia(req: Request, res: Response) {
    try {
      const { data } = req.query;

      if (!data) {
        return res.status(400).json({ error: true, message: "A data é obrigatória." });
      }

      const dataString = String(data); 
      const inicioDia = new Date(`${dataString}T00:00:00.000`);
      const fimDia = new Date(`${dataString}T23:59:59.999`);

      const escala = await Promotora.findAll({
        attributes: ['id', 'nome', 'foto_url', 'telefone', 'instagram'], 
        include: [
          // 1. O TRABALHO (Planejado + Ajustes Financeiros)
          {
            model: EventoPromotora,
            as: 'participacoes',
            required: true, 
            include: [
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                required: true, 
                where: { data_trabalho: dataString },
                attributes: [
                    'id', 
                    'horario_entrada', 
                    'horario_saida',   
                    'cache_dia', 
                    'horas_trabalhadas',
                    'horario_inicio_previsto', 
                    'horario_fim_previsto',    
                    'permite_intervalo',       
                    'tempo_intervalo_minutos'  
                ],
                include: [
                  {
                    model: AjusteDiaria, 
                    as: 'ajustes',
                    // --- REFATORAÇÃO: Incluído comprovante_url ---
                    attributes: ['id', 'tipo', 'valor', 'descricao', 'comprovante_url']
                  }
                ]
              },
              {
                model: Evento,
                as: 'evento',
                attributes: ['id', 'codigo', 'data_inicio', 'data_fim'],
                include: [
                  { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
                  { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] } 
                ]
              }
            ]
          },
          // 2. A EXECUÇÃO (Ponto Eletrônico)
          {
            model: RegistroPonto,
            as: 'registros_ponto',
            required: false, 
            where: {
              hora_registro: {
                [Op.between]: [inicioDia, fimDia]
              }
            },
            // --- REFATORAÇÃO: Incluído foto_url ---
            attributes: ['id', 'hora_registro', 'tipo_registro', 'localizacao', 'foto_url'],
            order: [['hora_registro', 'ASC']] 
          }
        ],
        order: [['nome', 'ASC']]
      });

      const promotorasCarregadas = escala as unknown as PromotoraCarregada[];

      const resultadoFormatado = promotorasCarregadas.map(p => {
        const participacao = p.participacoes[0];
        const diaria = participacao.diarias[0];
        const evento = participacao.evento;
        const pontos = p.registros_ponto || [];

        // Cálculo Financeiro
        let totalReceber = Number(diaria.cache_dia);
        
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
            tipo: evento.tipo_evento?.nome, 
            periodo: `${new Date(evento.data_inicio).toLocaleDateString()} até ${evento.data_fim ? new Date(evento.data_fim).toLocaleDateString() : '...'}`
          },
          
          escala_planejada: {
            id_diaria: diaria.id,
            entrada_prevista: diaria.horario_inicio_previsto, 
            saida_prevista: diaria.horario_fim_previsto,
            permite_intervalo: diaria.permite_intervalo,
            tempo_intervalo: diaria.tempo_intervalo_minutos
          },

          financeiro_estimado: {
            cache_base: Number(diaria.cache_dia).toFixed(2),
            extras: totalExtras.toFixed(2),
            descontos: totalDescontos.toFixed(2),
            total_dia: totalReceber.toFixed(2),
            detalhe_ajustes: diaria.ajustes.map(a => ({
                tipo: a.tipo,
                valor: a.valor,
                descricao: a.descricao,
                comprovante: a.comprovante_url // <-- Mapeado aqui
            }))
          },
          
          execucao_ponto: pontos.map(pto => ({
            id: pto.id,
            tipo: pto.tipo_registro,
            hora: pto.hora_registro,
            localizacao: pto.localizacao,
            foto_evidencia: pto.foto_url // <-- Mapeado aqui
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
   * Retorna lançamentos próximos do vencimento.
   */
  async getLancamentosPorVencimento(req: Request, res: Response) {
    try {
      // Data de hoje zerada (00:00:00) para comparação correta de datas
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      // Buscamos TUDO que está Pendente.
      // Removemos o filtro de 'data >= dataInicio' para que os atrasados (antigos) apareçam.
      const lancamentos = await LancamentoFinanceiro.findAll({
        where: {
          status: 'pendente' // Filtra apenas o que está aberto no banco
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
        // Ordena pela data: Os mais antigos (atrasados) aparecem primeiro no topo da lista
        order: [['data_vencimento', 'ASC']] 
      });

      const resultadoFormatado = lancamentos.map(lanc => {
        // Tipagem 'any' temporária para acessar includes dinâmicos com segurança
        const item: any = lanc; 
        
        // Resolve o nome da entidade (Cliente, Promotora ou Fornecedor)
        let nomeEntidade = 'N/A';
        if (item.cliente) {
            nomeEntidade = item.cliente.nome_fantasia || item.cliente.razao_social;
        } else if (item.promotora) {
            nomeEntidade = item.promotora.nome;
        } else if (item.fornecedor) {
            nomeEntidade = item.fornecedor.nome;
        }

        const dataVencimento = new Date(lanc.data_vencimento!);
        
        // --- LÓGICA DO STATUS CALCULADO (Opção 2) ---
        // Se for pendente e a data for menor que hoje, visualmente é 'atrasado'.
        let statusVisual = lanc.status;
        const isAtrasado = lanc.status === 'pendente' && dataVencimento < hoje;

        if (isAtrasado) {
          statusVisual = 'atrasado' as any; // Altera o status apenas para o JSON de retorno
        }

        return {
          id: lanc.id,
          descricao: lanc.descricao,
          valor: lanc.valor,
          vencimento: lanc.data_vencimento,
          tipo: lanc.tipo,
          
          // Aqui entregamos o status "mentiroso" (calculado) para o front-end saber pintar de vermelho
          status: statusVisual, 
          
          // Flag extra útil para lógica de UI (ex: exibir ícone de alerta)
          is_atrasado: isAtrasado,

          evento: item.evento ? item.evento.codigo : null,
          entidade: { 
            tipo: lanc.categoria_entidade, 
            nome: nomeEntidade 
          }
        };
      });

      return res.json(resultadoFormatado);

    } catch (error: any) {
      console.error("Erro ao buscar lançamentos por vencimento:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

  /**
   * Retorna lançamentos que vencem no dia selecionado.
   */
  async getLancamentosDoDia(req: Request, res: Response) {
    try {
      const { data } = req.query;
      if (!data) return res.status(400).json({ error: true, message: "A data é obrigatória." });
      
      const dataString = String(data);
      const inicioDia = new Date(`${dataString}T00:00:00.000`);
      const fimDia = new Date(`${dataString}T23:59:59.999`);

      const lancamentos = await LancamentoFinanceiro.findAll({
        where: { data_vencimento: { [Op.between]: [inicioDia, fimDia] } },
        attributes: ['id', 'descricao', 'valor', 'data_vencimento', 'tipo', 'status', 'categoria_entidade'],
        include: [
          { model: Evento, as: 'evento', attributes: ['id', 'codigo'] },
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia', 'razao_social'] },
          { model: Promotora, as: 'promotora', attributes: ['id', 'nome'] },
          { model: Fornecedor, as: 'fornecedor', attributes: ['id', 'nome'] }
        ],
        order: [['valor', 'DESC']]
      });

      const resultadoFormatado = lancamentos.map(lanc => {
        let nomeEntidade = 'N/A';
        const item = lanc as any;
        if (item.cliente) nomeEntidade = item.cliente.nome_fantasia || item.cliente.razao_social;
        else if (item.promotora) nomeEntidade = item.promotora.nome;
        else if (item.fornecedor) nomeEntidade = item.fornecedor.nome_fantasia;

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