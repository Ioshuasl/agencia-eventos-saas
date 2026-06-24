import type { EventoPublic } from '../../eventos/interfaces/evento_interface.js';
import type { ReceitaPublic } from '../../financeiro/interfaces/receita_interface.js';
import type { CreateReceitaParcelaInput } from '../../financeiro/interfaces/receita_parcela_interface.js';
import type { EventoDuracaoTipo } from '../../eventos/enum/index.js';
import type { OrcamentoPublic } from './orcamento_interface.js';

export interface AprovarOrcamentoInput {
  data_inicio: Date;
  data_fim: Date;
  nome?: string;
  descricao?: string | null;
  duracao_tipo?: EventoDuracaoTipo | null;
  valor_total?: number;
  parcelas?: CreateReceitaParcelaInput[];
}

export interface AprovarOrcamentoResult {
  orcamento: OrcamentoPublic;
  evento: EventoPublic;
  receita: ReceitaPublic;
}
