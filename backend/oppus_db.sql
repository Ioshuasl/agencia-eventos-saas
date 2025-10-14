CREATE TYPE tipo_chave_pix_enum AS ENUM (
    'CPF',
    'Email',
    'Telefone',
    'Aleatoria'
);

CREATE TYPE evento_status_enum AS ENUM (
    'aprovado',
    'em_andamento',
    'finalizado',
    'concluido'
);

CREATE TYPE avaliacao_entidade_enum AS ENUM (
    'cliente',
    'promotora',
    'fornecedor'
);

CREATE TYPE tipo_registro_enum AS ENUM (
    'entrada',
    'saida'
);

CREATE TYPE lancamento_tipo_enum AS ENUM (
    'receber',
    'pagar',
    'outros'
);

CREATE TYPE categoria_entidade_enum AS ENUM (
    'cliente',
    'promotora',
    'fornecedor',
    'outros_lancamentos'
);

CREATE TYPE lancamento_status_enum AS ENUM (
    'pendente',
    'pago',
    'recebido',
    'cancelado'
);

CREATE TYPE tipo_campo_enum AS ENUM (
    'texto',
    'numero',
    'data',
    'booleano',
    'selecao',
    'arquivo',
    'email'
);

CREATE TABLE usuario (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(20) UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    username VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE permissoes (
    id SERIAL PRIMARY KEY,
    acao VARCHAR(100) NOT NULL UNIQUE,
    descricao TEXT
);

CREATE TABLE usuario_permissao (
    usuario_id INT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    permissao_id INT NOT NULL REFERENCES permissoes(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, permissao_id)
);

CREATE TABLE endereco (
    id SERIAL PRIMARY KEY,
    logradouro VARCHAR(150) NOT NULL,
    numero VARCHAR(10) NOT NULL,
    complemento VARCHAR(100),
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado VARCHAR(2) NOT NULL,
    cep VARCHAR(15) NOT NULL
);

CREATE TABLE cliente (
    id SERIAL PRIMARY KEY,
    nome_fantasia VARCHAR(150) NOT NULL,
    razao_social VARCHAR(150),
    cnpj VARCHAR(20) NOT NULL UNIQUE,
    telefone_empresa VARCHAR(20) NOT NULL,
    representante VARCHAR(150) NOT NULL,
    cpf_representante VARCHAR(20),
    telefone_representante VARCHAR(20) NOT NULL,
    inscricao_estadual VARCHAR(50),
    inscricao_municipal VARCHAR(50),
    saldo_residual NUMERIC(12,2) DEFAULT 0.00, -- Para pagamentos antecipados
    endereco_id INT NOT NULL REFERENCES endereco(id) ON DELETE RESTRICT
);

CREATE TABLE promotora (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(20) NOT NULL UNIQUE,
    telefone VARCHAR(20) NOT NULL,
    possui_carro BOOLEAN NOT NULL,
    possui_moto BOOLEAN NOT NULL,
    tipo_chave_pix tipo_chave_pix_enum NOT NULL,
    chave_pix VARCHAR(150) NOT NULL,
    endereco_id INT NOT NULL REFERENCES endereco(id) ON DELETE RESTRICT
);

CREATE TABLE experiencia (
    id SERIAL PRIMARY KEY,
    descricao VARCHAR(150) NOT NULL UNIQUE
);

CREATE TABLE promotora_experiencia (
    promotora_id INT NOT NULL REFERENCES promotora(id) ON DELETE CASCADE,
    experiencia_id INT NOT NULL REFERENCES experiencia(id) ON DELETE CASCADE,
    tempo_em_meses INT CHECK (tempo_em_meses >= 0),
    PRIMARY KEY (promotora_id, experiencia_id)
);

CREATE TABLE fornecedor (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cnpj VARCHAR(20) NOT NULL UNIQUE,
    telefone VARCHAR(20) NOT NULL,
    endereco_id INT NOT NULL REFERENCES endereco(id) ON DELETE RESTRICT
);

CREATE TABLE avaliacao (
    id SERIAL PRIMARY KEY,
    entidade_tipo avaliacao_entidade_enum NOT NULL,
    entidade_id INT NOT NULL,
    nota INT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    comentario TEXT,
    data_avaliacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orcamento (
    id SERIAL PRIMARY KEY,
    cliente_id INT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE,
    usuario_id INT REFERENCES usuario(id) ON DELETE SET NULL,
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    valor_total NUMERIC(12,2) NOT NULL -- Valor total do orçamento
);

CREATE TABLE item_orcamento (
    id SERIAL PRIMARY KEY,
    orcamento_id INT NOT NULL REFERENCES orcamento(id) ON DELETE CASCADE,
    descricao VARCHAR(300) NOT NULL,
    tipo_unidade VARCHAR(50) NOT NULL, -- Ex: 'diária', 'und', 'hora', 'pacote'
    quantidade INT NOT NULL CHECK (quantidade > 0),
    valor_unitario NUMERIC(12,2) NOT NULL CHECK (valor_unitario >= 0),
    valor_total NUMERIC(12,2) GENERATED ALWAYS AS (quantidade * valor_unitario) STORED
);

CREATE TABLE evento (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE,
    status evento_status_enum NOT NULL DEFAULT 'aprovado',
    cliente_id INT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE,
    orcamento_id INT REFERENCES orcamento(id) ON DELETE SET NULL,
    data DATE NOT NULL,
    data_inicio DATE NOT NULL,
    data_fim DATE,
    tipo_evento VARCHAR(100) NOT NULL,
    valor NUMERIC(12,2) NOT NULL,
    valor_recebido NUMERIC(12,2),
    previsao_recebimento DATE,
    valor_promotoras NUMERIC(12,2),
    previsao_pagamento DATE,
    lucro NUMERIC(12,2)
);

CREATE TABLE evento_promotora (
    id SERIAL PRIMARY KEY,
    evento_id INT NOT NULL REFERENCES evento(id) ON DELETE CASCADE,
    promotora_id INT NOT NULL REFERENCES promotora(id) ON DELETE CASCADE,
    cache NUMERIC(12,2),
    gastos_extras NUMERIC(12,2) DEFAULT 0.00,
    descontos NUMERIC(12,2) DEFAULT 0.00,
    fotos TEXT,
    relatorio TEXT,
    valor_pago NUMERIC(12,2) GENERATED ALWAYS AS (cache + gastos_extras - descontos) STORED,
    data_pagamento DATE,
    UNIQUE(evento_id, promotora_id)
);

CREATE TABLE registro_ponto (
    id SERIAL PRIMARY KEY,
    promotora_id INT NOT NULL REFERENCES promotora(id) ON DELETE RESTRICT,
    evento_id INT NOT NULL REFERENCES evento(id) ON DELETE RESTRICT,
    hora_registro TIMESTAMP NOT NULL,
    tipo_registro tipo_registro_enum NOT NULL,
    localizacao VARCHAR(150), 
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(promotora_id, evento_id, tipo_registro, DATE(hora_registro))
);

CREATE TABLE evento_fornecedor (
    id SERIAL PRIMARY KEY,
    evento_id INT NOT NULL REFERENCES evento(id) ON DELETE CASCADE,
    fornecedor_id INT NOT NULL REFERENCES fornecedor(id) ON DELETE CASCADE,
    item_descricao VARCHAR(200) NOT NULL,
    valor NUMERIC(12,2) NOT NULL CHECK (valor > 0),
    data_pagamento DATE,
    UNIQUE(evento_id, fornecedor_id, item_descricao)
);

CREATE TABLE formulario (
    id SERIAL PRIMARY KEY,
    evento_id INT NOT NULL REFERENCES evento(id) ON DELETE CASCADE,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT
);

CREATE TABLE campo_formulario (
    id SERIAL PRIMARY KEY,
    formulario_id INT NOT NULL REFERENCES formulario(id) ON DELETE CASCADE,
    tipo_campo tipo_campo_enum NOT NULL,
    label VARCHAR(150) NOT NULL,
    obrigatorio BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE resposta_formulario (
    id SERIAL PRIMARY KEY,
    campo_id INT NOT NULL REFERENCES campo_formulario(id) ON DELETE CASCADE,
    promotora_id INT NOT NULL REFERENCES promotora(id) ON DELETE CASCADE,
    evento_id INT NOT NULL REFERENCES evento(id) ON DELETE CASCADE,
    resposta TEXT NOT NULL
);

CREATE TABLE lancamento_financeiro (
    id SERIAL PRIMARY KEY,
    codigo_evento VARCHAR(50),
    tipo lancamento_tipo_enum NOT NULL,
    categoria_entidade categoria_entidade_enum NOT NULL,
    entidade_id INT,
    descricao TEXT NOT NULL,
    valor NUMERIC(12,2) NOT NULL CHECK (valor > 0),
    data_vencimento DATE,
    data_liquidacao DATE,
    status lancamento_status_enum NOT NULL DEFAULT 'pendente',
    forma_pagamento VARCHAR(50), 
    usuario_lancamento INT REFERENCES usuario(id) ON DELETE SET NULL,
    evento_id INT REFERENCES evento(id) ON DELETE SET NULL,
    evento_promotora_id INT REFERENCES evento_promotora(id) ON DELETE SET NULL,
    evento_fornecedor_id INT REFERENCES evento_fornecedor(id) ON DELETE SET NULL);
