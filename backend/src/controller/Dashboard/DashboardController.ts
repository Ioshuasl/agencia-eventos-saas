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

// Interface local expandida para cobrir a árvore completa de dados e os NOVOS CAMPOS
interface PromotoraCarregada extends PromotoraInterface {
  participacoes: (EventoPromotoraInterface & {
    diarias: (DiaTrabalhoPromotoraInterface & {
      ajustes: AjusteDiariaInterface[]; 
      // Adicionamos os campos novos aqui para o TS reconhecer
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
  registros_ponto?: RegistroPontoInterface[]; 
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
          // 1. O TRABALHO (Planejado)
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
                // --- ATUALIZAÇÃO AQUI: BUSCANDO OS NOVOS CAMPOS ---
                attributes: [
                    'id', 
                    'horario_entrada', // Executado
                    'horario_saida',   // Executado
                    'cache_dia', 
                    'horas_trabalhadas',
                    'horario_inicio_previsto', // Planejado (Novo)
                    'horario_fim_previsto',    // Planejado (Novo)
                    'permite_intervalo',       // Regra (Novo)
                    'tempo_intervalo_minutos'  // Regra (Novo)
                ],
                include: [
                  {
                    model: AjusteDiaria, 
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
                  { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] } 
                ]
              }
            ]
          },
          // 2. A EXECUÇÃO (Realidade - Ponto)
          {
            model: RegistroPonto,
            as: 'registros_ponto',
            required: false, 
            where: {
              hora_registro: {
                [Op.between]: [inicioDia, fimDia]
              }
            },
            attributes: ['id', 'hora_registro', 'tipo_registro', 'localizacao'],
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
          
          // --- ATUALIZAÇÃO AQUI: MAPEANDO O PLANEJAMENTO ---
          escala_planejada: {
            id_diaria: diaria.id,
            // Agora usamos os campos _previsto para mostrar a agenda no Dashboard
            entrada_prevista: diaria.horario_inicio_previsto, 
            saida_prevista: diaria.horario_fim_previsto,
            
            // Campos de controle extras (opcionais para o front por enquanto)
            permite_intervalo: diaria.permite_intervalo,
            tempo_intervalo: diaria.tempo_intervalo_minutos
          },
          // -----------------------------------------------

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
            tipo: pto.tipo_registro,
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

  // ... (Os métodos getLancamentosPorVencimento e getLancamentosDoDia permanecem iguais) ...
  async getLancamentosPorVencimento(req: Request, res: Response) {
    try {
      const { data } = req.query;
      if (!data) return res.status(400).json({ error: true, message: "A data de início é obrigatória." });
      const dataInicio = String(data);

      const lancamentos = await LancamentoFinanceiro.findAll({
        where: { data_vencimento: { [Op.gte]: new Date(dataInicio) } },
        attributes: ['id', 'descricao', 'valor', 'data_vencimento', 'tipo', 'status', 'categoria_entidade'],
        include: [
          { model: Evento, as: 'evento', attributes: ['id', 'codigo'] },
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia', 'razao_social'] },
          { model: Promotora, as: 'promotora', attributes: ['id', 'nome'] },
          { model: Fornecedor, as: 'fornecedor', attributes: ['id', 'nome'] }
        ],
        order: [['data_vencimento', 'ASC']]
      });

      const resultadoFormatado = lancamentos.map(lanc => {
        let nomeEntidade = 'N/A';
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
          entidade: { tipo: lanc.categoria_entidade, nome: nomeEntidade }
        };
      });
      return res.json(resultadoFormatado);
    } catch (error: any) {
      console.error("Erro ao buscar lançamentos financeiros:", error);
      return res.status(500).json({ error: true, message: error.message });
    }
  }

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