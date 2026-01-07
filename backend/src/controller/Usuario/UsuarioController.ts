import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Usuario, Permissao, UsuarioPermissao } from '../../models'; 
import sequelize from '../../config/database';
import { type UsuarioInterfaceCreationAttributes } from '../../interfaces/Usuario/UsuarioInterface';
import { Op } from 'sequelize';

const JWT_SECRET = String(process.env.JWT_SECRET);
console.log(JWT_SECRET)

class UsuarioController {

  /**
   * Cria um novo usuário com senha criptografada.
   * @param data Dados para a criação do usuário.
   * @returns O objeto do usuário criado (sem a senha).
   */
  async createUser(data: UsuarioInterfaceCreationAttributes & { permissoes?: number[] }) {
    const t = await sequelize.transaction(); // Inicia a transação
    try {
      const { permissoes, ...dadosUsuario } = data;

      // 1. Criptografa a senha
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(dadosUsuario.senha!, salt);

      // 2. Cria o usuário dentro da transação
      const novoUsuario = await Usuario.create({
        ...dadosUsuario,
        senha: hashedPassword,
      }, { transaction: t });

      // 3. Se um array de permissões foi fornecido, associa-as ao usuário
      if (permissoes && permissoes.length > 0) {
        const associacoes = permissoes.map(permissaoId => ({
          usuario_id: novoUsuario.id,
          permissao_id: permissaoId,
        }));
        await UsuarioPermissao.bulkCreate(associacoes, { transaction: t });
      }

      // 4. Se tudo deu certo, commita a transação
      await t.commit();

      // 5. Retorna o usuário sem o campo da senha por segurança
      const { senha, ...usuarioSemSenha } = novoUsuario.get({ plain: true });
      return usuarioSemSenha;

    } catch (error: any) {
      // 6. Se algo deu errado, desfaz tudo (rollback)
      await t.rollback();
      console.error("Erro ao criar usuário:", error);
      return { error: true, message: error.message };
    }
  }
  
  async login(identificador: string, senhaNaoCriptografada: string) {
    try {

      const identificadorNumerico = identificador.replace(/\D/g, '');

      const usuario = await Usuario.findOne({
        where: {
          [Op.or]: [
            { email: identificador },
            { username: identificador },
            { cpf: identificadorNumerico } // Verifica CPF apenas números se o usuário digitou pontuação
          ]
        }
      });
      if (!usuario) {
        return { error: true, message: 'Credenciais inválidas.' }; // Usuário não encontrado
      }

      // 2. Compara a senha enviada com a senha criptografada no banco
      const senhaValida = await bcrypt.compare(senhaNaoCriptografada, usuario.senha);
      if (!senhaValida) {
        return { error: true, message: 'Credenciais inválidas.' }; // Senha incorreta
      }

      // 3. Gera o Token JWT
      // ================== ALTERAÇÃO AQUI ==================
      // Adiciona o 'tipo' para padronizar o payload
      const payload = { 
        id: usuario.id, 
        email: usuario.email, 
        tipo: 'usuario' as const 
      };
      // ====================================================
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

      // 4. Retorna o token e os dados do usuário (sem a senha)
      const { senha, ...usuarioSemSenha } = usuario.get({ plain: true });
      return { usuario: usuarioSemSenha, token };

    } catch (error: any) {
      console.error("Erro no login:", error);
      return { error: true, message: error.message };
    }
  }
  
  /**
   * Busca todos os usuários.
   * @returns Um array com todos os usuários (sem as senhas).
   */
  async findAllUsers() {
    try {
      const usuarios = await Usuario.findAll({
        attributes: { exclude: ['senha'] },
        include: [{
          model: Permissao,
          as: 'permissoes',
          through: { attributes: [] } // Não inclui os dados da tabela de junção
        }]
      });
      return usuarios;
    } catch (error: any) {
      console.error("Erro ao buscar usuários:", error);
      return { error: true, message: error.message };
    }
  }

  /**
   * Busca um usuário pelo ID.
   * @param id O ID do usuário.
   * @returns O objeto do usuário (sem a senha) e suas permissões.
   */
  async findUserById(id: number) {
    try {
      const usuario = await Usuario.findByPk(id, {
        attributes: { exclude: ['senha'] },
        include: [{
          model: Permissao,
          as: 'permissoes',
          through: { attributes: [] } // Não inclui os dados da tabela de junção
        }]
      });
      return usuario;
    } catch (error: any) {
      console.error(`Erro ao buscar usuário ${id}:`, error);
      return { error: true, message: error.message };
    }
  }

  async findUsuarioByTelefone(telefone: string) {
    try {
      const numeroLimpo = telefone.replace(/\D/g, '');

      const usuario = await Usuario.findOne({
        where: {
          numero_telefone: { [Op.like]: `%${numeroLimpo}%` }
        },
        attributes: { exclude: ['senha'] },
        include: [{
          model: Permissao,
          as: 'permissoes',
          through: { attributes: [] }
        }]
      });

      return usuario;
    } catch (error: any) {
      console.error("Erro ao buscar usuário por telefone:", error);
      return { error: true, message: error.message || "Erro ao buscar usuário." };
    }
  }

  /**
   * Atualiza um usuário.
   * @param id O ID do usuário a ser atualizado.
   * @param data Os dados para atualizar.
   * @returns O usuário atualizado (sem a senha).
   */
  async updateUser(id: number, data: Partial<UsuarioInterfaceCreationAttributes> & { permissoes?: number[] }) {
    const t = await sequelize.transaction(); // 1. Inicia transação
    try {
      // Separa as permissões dos dados do usuário
      const { permissoes, ...dadosUsuario } = data;

      // Lógica de Senha: Se vier vazia ou não vier, remove do objeto para não sobrescrever
      if (dadosUsuario.senha) {
        const salt = await bcrypt.genSalt(10);
        dadosUsuario.senha = await bcrypt.hash(dadosUsuario.senha, salt);
      } else {
        delete dadosUsuario.senha; 
      }

      // 2. Atualiza os dados básicos na tabela Usuario
      const [updated] = await Usuario.update(dadosUsuario, { 
        where: { id },
        transaction: t 
      });

      // Se não encontrou o usuário para atualizar (updated = 0), mas o ID existe, 
      // o Sequelize pode retornar 0 se os dados forem idênticos. 
      // Então fazemos uma verificação de existência antes ou assumimos sucesso se não der erro.
      // Mas para segurança, verificamos se o usuário existe primeiro ou confiamos no fluxo.
      
      // 3. Atualiza as Permissões (Se o array foi enviado)
      if (permissoes && Array.isArray(permissoes)) {
        // A. Remove TODAS as permissões antigas deste usuário
        await UsuarioPermissao.destroy({
          where: { usuario_id: id },
          transaction: t
        });

        // B. Insere as novas permissões (se houver alguma)
        if (permissoes.length > 0) {
          const novasPermissoes = permissoes.map(permId => ({
            usuario_id: id,
            permissao_id: permId
          }));
          
          await UsuarioPermissao.bulkCreate(novasPermissoes, { transaction: t });
        }
      }

      await t.commit(); // 4. Salva tudo

      // 5. Retorna o usuário atualizado com as novas permissões carregadas
      return this.findUserById(id);

    } catch (error: any) {
      await t.rollback(); // Desfaz tudo em caso de erro
      console.error(`Erro ao atualizar usuário ${id}:`, error);
      return { error: true, message: error.message };
    }
  }

  /**
   * Atualiza em massa quem recebe um tipo específico de notificação.
   * Usado pelo Painel de Configuração do WhatsApp.
   */
  async atualizarDistribuicaoNotificacao(tipoNotificacao: string, usuariosIds: number[]) {
    const t = await sequelize.transaction();
    try {
      // 1. Busca todos os usuários para iterar e atualizar o JSON
      // Nota: Poderíamos fazer um update direto via SQL com JSONB_SET, 
      // mas via código fica mais seguro e fácil de manter a lógica.
      const todosUsuarios = await Usuario.findAll({ transaction: t });

      for (const usuario of todosUsuarios) {
        // Pega a config atual ou cria objeto vazio
        const configAtual = usuario.configuracao_notificacoes || {};
        
        // Verifica se este usuário está na lista dos que devem receber
        const deveReceber = usuariosIds.includes(usuario.id);

        // Cria a nova config atualizando apenas a chave específica
        const novaConfig = {
            ...configAtual,
            [tipoNotificacao]: deveReceber
        };

        // Atualiza no banco
        // Importante: O Sequelize detecta mudança em JSON, mas às vezes precisa forçar
        usuario.set('configuracao_notificacoes', novaConfig); 
        await usuario.save({ transaction: t });
      }

      await t.commit();
      return { message: 'Distribuição de notificações atualizada com sucesso.' };

    } catch (error: any) {
      await t.rollback();
      console.error("Erro na distribuição de notificações:", error);
      return { error: true, message: error.message };
    }
  }

  /**
   * Deleta um usuário.
   * @param id O ID do usuário a ser deletado.
   * @returns Uma mensagem de sucesso.
   */
  async deleteUser(id: number) {
    try {
      const deleted = await Usuario.destroy({ where: { id } });
      if (deleted) {
        return { message: "Usuário deletado com sucesso." };
      }
      return { error: true, message: 'Usuário não encontrado.' };
    } catch (error: any) {
      console.error(`Erro ao deletar usuário ${id}:`, error);
      return { error: true, message: error.message };
    }
  }

  /**
   * Adiciona uma permissão a um usuário.
   * @param usuario_id O ID do usuário.
   * @param permissao_id O ID da permissão.
   */
  async addUserPermission(usuario_id: number, permissao_id: number) {
    try {
      // Opcional: verificar se usuário e permissão existem antes de criar a associação
      await UsuarioPermissao.create({ usuario_id, permissao_id });
      return { message: 'Permissão adicionada com sucesso.' };
    } catch (error: any) {
      // Trata erro de violação de chave primária (permissão já existe)
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: 'Usuário já possui esta permissão.' };
      }
      console.error(`Erro ao adicionar permissão:`, error);
      return { error: true, message: 'Erro ao adicionar permissão.' };
    }
  }

  /**
   * Remove uma permissão de um usuário.
   * @param usuario_id O ID do usuário.
   * @param permissao_id O ID da permissão.
   */
  async removeUserPermission(usuario_id: number, permissao_id: number) {
    try {
      const deleted = await UsuarioPermissao.destroy({ where: { usuario_id, permissao_id } });
      if (deleted) {
        return { message: 'Permissão removida com sucesso.' };
      }
      return { error: true, message: 'Permissão não encontrada para este usuário.' };
    } catch (error: any) {
      console.error(`Erro ao remover permissão:`, error);
      return { error: true, message: 'Erro ao remover permissão.' };
    }
  }
}

export default new UsuarioController();