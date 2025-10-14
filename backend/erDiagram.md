```mermaid
erDiagram
    usuario {
        INT id PK
        VARCHAR nome
        VARCHAR email
        VARCHAR senha
    }
    endereco {
        INT id PK
        VARCHAR logradouro
        VARCHAR numero
        VARCHAR complemento
        VARCHAR bairro
        VARCHAR cidade
        VARCHAR estado
        VARCHAR cep
    }
    cliente {
        INT id PK
        VARCHAR nome_fantasia
        VARCHAR razao_social
        VARCHAR cnpj
        VARCHAR telefone_empresa
        VARCHAR representante
        VARCHAR cpf_representante
        VARCHAR telefone_representante
        VARCHAR inscricao_estadual
        VARCHAR inscricao_municipal
        NUMERIC saldo_residual
        INT endereco_id FK
    }
    fornecedor {
        INT id PK
        VARCHAR nome
        VARCHAR cnpj
        VARCHAR telefone
        INT endereco_id FK
    }
    promotora {
        INT id PK
        VARCHAR nome
        VARCHAR cpf
        VARCHAR telefone
        BOOLEAN possui_carro
        BOOLEAN possui_moto
        tipo_chave_pix_enum tipo_chave_pix
        VARCHAR chave_pix
        INT endereco_id FK
    }
    experiencia {
        INT id PK
        VARCHAR descricao
    }
    promotora_experiencia {
        INT promotora_id PK, FK
        INT experiencia_id PK, FK
        INT tempo_em_meses
    }
    avaliacao {
        INT id PK
        VARCHAR entidade_tipo
        INT entidade_id
        INT nota
        TEXT comentario
        TIMESTAMP data_avaliacao
    }
    produtos {
        INT id PK
        VARCHAR descricao
        NUMERIC preco_unitario
        VARCHAR tipo_unidade
    }
    orcamento {
        INT id PK
        INT cliente_id FK
        INT usuario_id FK
        DATE data
        NUMERIC valor_total
    }
    item_orcamento {
        INT id PK
        INT orcamento_id FK
        INT produto_id FK
        INT quantidade
        NUMERIC valor_unitario
        NUMERIC valor_total
    }
    evento {
        INT id PK
        VARCHAR codigo
        VARCHAR status
        INT cliente_id FK
        INT orcamento_id FK
        DATE data
        DATE data_inicio
        DATE data_fim
        VARCHAR tipo_evento
        NUMERIC valor
        NUMERIC valor_recebido
        DATE previsao_recebimento
        NUMERIC valor_promotoras
        DATE previsao_pagamento
        NUMERIC lucro
    }
    evento_promotora {
        INT id PK
        INT evento_id FK
        INT promotora_id FK
        NUMERIC cache
        NUMERIC gastos_extras
        NUMERIC descontos
        TEXT fotos
        TEXT relatorio
        NUMERIC valor_pago
        DATE data_pagamento
    }
    evento_fornecedor {
        INT id PK
        INT evento_id FK
        INT fornecedor_id FK
        VARCHAR item_descricao
        NUMERIC valor
        DATE data_pagamento
    }
    registro_ponto {
        INT id PK
        INT promotora_id FK
        INT evento_id FK
        TIMESTAMP hora_registro
        VARCHAR tipo_registro
        VARCHAR localizacao
        TIMESTAMP data_criacao
    }
    formulario {
        INT id PK
        INT evento_id FK
        VARCHAR titulo
        TEXT descricao
    }
    campo_formulario {
        INT id PK
        INT formulario_id FK
        VARCHAR tipo_campo
        VARCHAR label
        BOOLEAN obrigatorio
    }
    resposta_formulario {
        INT id PK
        INT campo_id FK
        INT promotora_id FK
        INT evento_id FK
        TEXT resposta
    }
    lancamento_financeiro {
        INT id PK
        VARCHAR codigo_evento
        VARCHAR tipo
        VARCHAR categoria_entidade
        INT entidade_id
        TEXT descricao
        NUMERIC valor
        DATE data_vencimento
        DATE data_liquidacao
        VARCHAR status
        VARCHAR forma_pagamento
        INT usuario_lancamento FK
        INT evento_id FK
        INT evento_promotora_id FK
        INT evento_fornecedor_id FK
    }
    usuario ||--o{ orcamento : cria
    usuario ||--o{ lancamento_financeiro : "lança"
    endereco ||--o{ cliente : "local de"
    endereco ||--o{ fornecedor : "local de"
    endereco ||--o{ promotora : "local de"
    cliente ||--o{ orcamento : "solicita"
    cliente ||--o{ evento : "relacionado a"
    orcamento ||--o{ item_orcamento : "contém"
    produtos ||--o{ item_orcamento : "referenciado em"
    orcamento ||--o{ evento : "relacionado a"
    evento ||--o{ evento_promotora : "possui"
    evento ||--o{ evento_fornecedor : "possui"
    evento ||--o{ registro_ponto : "tem"
    evento ||--o{ formulario : "formulário de"
    evento ||--o{ lancamento_financeiro : "gera"
    promotora ||--o{ evento_promotora : participa
    fornecedor ||--o{ evento_fornecedor : participa
    promotora ||--o{ registro_ponto : registra
    promotora ||--o{ resposta_formulario : responde
    formulario ||--o{ campo_formulario : possui
    campo_formulario ||--o{ resposta_formulario : respondido_por
    experiencia ||--o{ promotora_experiencia : "é relacionada a"
    promotora ||--o{ promotora_experiencia : "tem"
    cliente ||--o{ avaliacao : avaliado
    fornecedor ||--o{ avaliacao : avaliado
    promotora ||--o{ avaliacao : avaliado
```