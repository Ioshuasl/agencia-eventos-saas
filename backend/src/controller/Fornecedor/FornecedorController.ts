import sequelize from '../../config/database';
import { Fornecedor, Endereco, Avaliacao, ProdutoFornecedor, CategoriaFornecedor, Evento, TipoEvento } from '../../models';
import { FornecedorCreationInterface } from '../../interfaces/Fornecedor/FornecedorInterface';
import { EnderecoCreationInterface } from '../../interfaces/Endereco/EnderecoInterface';
import { ProdutoFornecedorInterface, ProdutoFornecedorCreationInterface } from '../../interfaces/Fornecedor/ProdutoFornecedorInterface';
import { Op } from 'sequelize';

type FornecedorCompletoCreation = FornecedorCreationInterface & {
  endereco: EnderecoCreationInterface;
  produtos?: ProdutoFornecedorCreationInterface[];
};

type ProdutoUpsert = Partial<ProdutoFornecedorInterface> & { id?: number };

type FornecedorCompletoUpdate = Partial<Omit<FornecedorCreationInterface, 'id' | 'categoriaFornecedor_id'>> & { // categoria_id é tratada separadamente
  categoriaFornecedor_id?: number; // Permite a atualização da categoria
  endereco?: Partial<EnderecoCreationInterface>;
  produtos?: ProdutoUpsert[];
};

export interface FornecedorFilterParams {
  page?: number;
  limit?: number;
  search?: string; // Busca unificada
  cidade?: string;
  estado?: string;
  categoria_id?: number | string;
}


class FornecedorController {

  /**
   * Cria um novo fornecedor, seu endereço e seus produtos iniciais.
   * Agora também valida o categoriaFornecedor_id.
   */
  async createFornecedor(data: FornecedorCompletoCreation) {

    const fornecedorExistente = await Fornecedor.findOne({ 
      where: { cnpj: data.cnpj } 
    });

    if (fornecedorExistente) {
      return { 
        error: true, 
        message: "Já existe um fornecedor cadastrado com este CNPJ." 
      };
    }
    
    const t = await sequelize.transaction();
    try {
      // Separa os dados
      const { endereco, produtos, ...dadosFornecedor } = data;

      // 1. Valida a Categoria
      if (dadosFornecedor.categoriaFornecedor_id) {
        const categoria = await CategoriaFornecedor.findByPk(dadosFornecedor.categoriaFornecedor_id, { transaction: t }); //
        if (!categoria) {
          throw new Error('Categoria não encontrada.');
        }
      }

      // 2. Cria o endereço
      const novoEndereco = await Endereco.create(endereco, { transaction: t });

      // 3. Cria o fornecedor (dadosFornecedor já contém categoria_id)
      const novoFornecedor = await Fornecedor.create({
        ...dadosFornecedor,
        endereco_id: novoEndereco.id,
      }, { transaction: t });

      // 4. Se houver produtos, cria-os
      if (produtos && produtos.length > 0) {
        const produtosComId = produtos.map(p => ({
          ...p,
          fornecedor_id: novoFornecedor.id
        }));
        await ProdutoFornecedor.bulkCreate(produtosComId, { transaction: t });
      }

      await t.commit();
      return this.findFornecedorById(novoFornecedor.id);
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar fornecedor:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar fornecedor." };
    }
  }

  /**
   * Busca todos os fornecedores, incluindo endereço e categoria.
   */
  async findAllFornecedores(params: FornecedorFilterParams) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search, 
        cidade, 
        estado,
        categoria_id
      } = params;

      const offset = (page - 1) * limit;

      // 1. Filtro Principal (Fornecedor)
      const whereFornecedor: any = {};

      if (search) {
        const searchDigits = search.replace(/\D/g, ''); 
        
        const orConditions: any[] = [
           { nome: { [Op.iLike]: `%${search}%` } }
        ];

        // Se houver números, busca em campos numéricos
        if (searchDigits.length > 0 || search.length > 0) {
             orConditions.push({ cnpj: { [Op.like]: `%${searchDigits || search}%` } });
             orConditions.push({ telefone: { [Op.like]: `%${searchDigits || search}%` } });
        }

        whereFornecedor[Op.or] = orConditions;
      }

      if (categoria_id && categoria_id !== 'all') {
        whereFornecedor.categoriaFornecedor_id = categoria_id;
      }

      // 2. Filtro de Endereço
      const whereEndereco: any = {};
      if (cidade) {
        whereEndereco.cidade = { [Op.iLike]: `%${cidade}%` };
      }
      if (estado && estado !== 'all') {
        whereEndereco.estado = estado;
      }

      // 3. Executa findAndCountAll
      const { count, rows } = await Fornecedor.findAndCountAll({
        where: whereFornecedor,
        include: [
          { 
            model: Endereco, 
            as: 'endereco',
            where: Object.keys(whereEndereco).length > 0 ? whereEndereco : undefined,
            required: Object.keys(whereEndereco).length > 0
          },
          { model: CategoriaFornecedor, as: 'categoria' },
          { model: Avaliacao, as: 'avaliacoes' },
        ],
        distinct: true, 
        order: [['nome', 'ASC']],
        limit: limit,
        offset: offset,
      });

      return {
        data: rows,
        meta: {
          totalItems: count,
          totalPages: Math.ceil(count / limit),
          currentPage: page,
          itemsPerPage: limit
        }
      };

    } catch (error: any) {
      console.error("Erro ao buscar fornecedores:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca apenas o ID e o Nome de todos os fornecedores (para listas/selects).
   * @returns Um array de fornecedores com { id, nome }.
   */
  async findAllFornecedoresList() {
    try {
      const fornecedores = await Fornecedor.findAll({
        attributes: ['id', 'nome'], //
        order: [['nome', 'ASC']],
      });
      return fornecedores;
    } catch (error: any) {
      console.error("Erro ao buscar lista de fornecedores:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar lista de fornecedores." };
    }
  }

  /**
   * Busca um fornecedor por ID, incluindo tudo (endereço, categoria, avaliações, produtos).
   */
  async findFornecedorById(id: number) {
    try {
      const fornecedor = await Fornecedor.findByPk(id, {
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
          { model: ProdutoFornecedor, as: 'produtos' },
          { model: CategoriaFornecedor, as: 'categoria' },
          {
            model: Evento, // Inclui o modelo Evento
            as: 'eventos', // <--- ALIAS A SER VERIFICADO NO index.ts
            attributes: ['id','codigo', 'valor'], // Filtra 'codigo' e 'valor' do Evento
            through: { attributes: [] }, // Oculta os campos da tabela de junção (EventoFornecedor)
            include: [
              {
                model: TipoEvento, // Inclui o TipoEvento
                as: 'tipo_evento', // Alias definido em index.ts (Evento -> TipoEvento)
                attributes: ['nome'], // Filtra apenas o nome do TipoEvento
              }
            ]
          }
        ],
      });
      return fornecedor;
    } catch (error: any) {
      console.error(`Erro ao buscar fornecedor com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um fornecedor, seu endereço e/ou seus produtos (cria ou atualiza).
   * Agora também valida o categoriaFornecedor_id, se ele for alterado.
   */
  async updateFornecedor(id: number, data: FornecedorCompletoUpdate) {
    const t = await sequelize.transaction();
    try {
      const fornecedor = await Fornecedor.findByPk(id);
      if (!fornecedor) throw new Error('Fornecedor não encontrado.');

      const { endereco, produtos, ...dadosFornecedor } = data;

      // 1. Valida a Categoria (apenas se estiver sendo alterada)
      if (dadosFornecedor.categoriaFornecedor_id) {
        const categoria = await CategoriaFornecedor.findByPk(dadosFornecedor.categoriaFornecedor_id, { transaction: t });
        if (!categoria) {
          throw new Error('Nova categoria não encontrada.');
        }
      }

      // 2. Atualiza o endereço (se fornecido)
      if (endereco) {
        await Endereco.update(endereco, { where: { id: fornecedor.endereco_id }, transaction: t });
      }

      // 3. Atualiza os dados do fornecedor (se fornecido)
      if (Object.keys(dadosFornecedor).length > 0) {
        await Fornecedor.update(dadosFornecedor, { where: { id }, transaction: t });
      }

      // 4. Processa os produtos (Upsert: Update or Insert)
      if (produtos && produtos.length > 0) {
        await Promise.all(
          produtos.map(async (produtoData) => {
            if (produtoData.id) {
              // ATUALIZAR PRODUTO
              await ProdutoFornecedor.update(produtoData, {
                where: { id: produtoData.id, fornecedor_id: id },
                transaction: t
              });
            } else {
              // CRIAR NOVO PRODUTO
              await ProdutoFornecedor.create({
                ...produtoData,
                fornecedor_id: id
              } as ProdutoFornecedorCreationInterface, {
                transaction: t
              });
            }
          })
        );
      }

      await t.commit();
      return this.findFornecedorById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar fornecedor com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um fornecedor.
   */
  async deleteFornecedor(id: number) {
    const t = await sequelize.transaction();
    try {
      const fornecedor = await Fornecedor.findByPk(id);
      if (!fornecedor) throw new Error('Fornecedor não encontrado.');

      await fornecedor.destroy({ transaction: t });

      await t.commit();
      return { message: "Fornecedor deletado com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar fornecedor com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new FornecedorController();