> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `financeiro`

**Pasta:** `backend/src/modules/financeiro/`  
**RFs:** RF044–RF050, RF050a–d, RF061 (despesa), RF008a (NF)  
**Tabelas:** `receitas`, `receita_parcelas`, `despesas`, `despesas_recorrentes`, `plano_contas_categorias`, `notas_fiscais`, `pagamentos_membros`

---

### FIN-01 — Receitas e parcelas

**RFs:** RF044–RF046, RF045 | **Depende:** TX-03, ORC-04

- [ ] `receita_interface.ts`, `receita_parcela_interface.ts`
- [ ] `receita_model.ts`, `receita_parcela_model.ts`
- [ ] `receita_schema.ts`, `parcela_schema.ts`
- [ ] `receita_repository.ts`
- [ ] `receita_service.ts` — criar na aprovação; status parcelas (pendente/pago/vencido)
- [ ] `receita_controller.ts`
- [ ] `receita_routes.ts`
- [ ] testes

---

### FIN-02 — Despesas por evento

**RFs:** RF047 (parcial), despesas RF047–049 | **Depende:** EVT-01

- [ ] `despesa_interface.ts`
- [ ] `despesa_model.ts`
- [ ] `despesa_schema.ts`
- [ ] `despesa_repository.ts`
- [ ] `despesa_service.ts` — tipos fornecedor/equipe/recorrente
- [ ] `despesa_controller.ts`
- [ ] `despesa_routes.ts`
- [ ] testes

---

### FIN-03 — Despesas recorrentes

**RFs:** RF050 | **Tabelas:** `despesas_recorrentes` | **Depende:** FIN-02

- [ ] `despesa_recorrente_interface.ts`
- [ ] `despesa_recorrente_model.ts`
- [ ] `despesa_recorrente_schema.ts`
- [ ] `despesa_recorrente_repository.ts`
- [ ] `despesa_recorrente_service.ts`
- [ ] `despesa_recorrente_controller.ts`
- [ ] `despesa_recorrente_routes.ts`

---

### FIN-04 — Pagamentos a membros e saldo devedor

**RFs:** RF047–RF049, RF048 | **Depende:** EQU-04, EVT-07, FIN-02

- [ ] `pagamento_membro_interface.ts`
- [ ] `pagamento_membro_model.ts`
- [ ] `pagamento_membro_schema.ts`
- [ ] `pagamento_membro_repository.ts`
- [ ] `pagamento_membro_service.ts` — progressivo por diária; saldo devedor
- [ ] `pagamento_membro_controller.ts`
- [ ] rotas pagamentos + gerar ao finalizar evento
- [ ] testes

---

### FIN-05 — Plano de contas e notas fiscais

**RFs:** RF050a, RF050b, RF008a | **Tabelas:** `plano_contas_categorias`, `notas_fiscais` | **Depende:** EVT-01

- [ ] `plano_contas_interface.ts`
- [ ] `plano_contas_categoria_model.ts`, `nota_fiscal_model.ts`
- [ ] `plano_contas_schema.ts`, `nota_fiscal_schema.ts`
- [ ] `plano_contas_repository.ts`, `nota_fiscal_repository.ts`
- [ ] `plano_contas_service.ts`, `nota_fiscal_service.ts` — hierarquia; anexo NF (S3)
- [ ] controllers + routes
- [ ] testes

---

### FIN-06 — Movimentações consolidadas

**RFs:** RF050d | **Depende:** FIN-01, FIN-02

- [ ] `movimentacao_interface.ts`
- [ ] `movimentacao_query_service.ts` — contas a pagar/receber
- [ ] `movimentacao_controller.ts`
- [ ] `GET /api/financeiro/movimentacoes`

---

### FIN-07 — Visão por evento e indicadores

**RFs:** RF007c (comparativo), RF050c | **Depende:** FIN-01–06, EVT-04

- [ ] `financeiro_evento_interface.ts`
- [ ] `financeiro_evento_service.ts` — consolidado evento; budget previsto vs realizado
- [ ] `financeiro_grafico_service.ts` — curva de caixa, margens (dados para dashboard)
- [ ] controllers + routes `/api/financeiro/eventos/:id`, `/api/financeiro/graficos`

---

### FIN-08 — Comprovantes em despesas (upload)

**RFs:** RF061 | **Depende:** storage S3, FIN-02, EQU-07

- [ ] `comprovante_schema.ts`
- [ ] upload em `despesa_service.ts` ou service dedicado
- [ ] testes upload

---

### FIN-09 — Exportar API pública

- [ ] `financeiro_public.ts` — `ReceitaService`, `FinanceiroEventoService` para TX-03, dashboard
