import { OrcamentoNotification } from './OrcamentoNotification';
import { PromotoraNotification } from './PromotoraNotification';
import { OperacionalNotification } from './OperacionalNotification';
import { FinanceiroNotification } from './FinanceiroNotification';

class NotificationServiceFacade {
  public orcamento: OrcamentoNotification;
  public promotora: PromotoraNotification;
  public operacional: OperacionalNotification;
  public financeiro: FinanceiroNotification;

  constructor() {
    this.orcamento = new OrcamentoNotification();
    this.promotora = new PromotoraNotification();
    this.operacional = new OperacionalNotification();
    this.financeiro = new FinanceiroNotification();
  }
  
  // OPCIONAL: Métodos "proxy" se você não quiser mudar o código antigo agora.
  // Exemplo:
  /*
  async notificarOrcamentoAprovado(eventoId: number) {
      return this.orcamento.notificarOrcamentoAprovado(eventoId);
  }
  */
}

export default new NotificationServiceFacade();