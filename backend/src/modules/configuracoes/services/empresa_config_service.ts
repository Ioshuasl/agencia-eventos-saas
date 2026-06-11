import sequelize from '../../../shared/config/database.js';
import { getS3BucketName } from '../../../shared/config/s3.js';
import type { MulterMemoryFile } from '../../../shared/integrations/storage/storage_types.js';
import {
  StorageFolders,
  deleteFromS3,
  uploadToS3,
} from '../../../shared/integrations/storage/index.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { enderecoRepository } from '../../enderecos/repositories/endereco_repository.js';
import type {
  AutocadastroFlags,
  EmpresaConfigAttributes,
  EmpresaConfigPublic,
  PortalFlags,
  UpdateEmpresaDadosInput,
  UpdateAutocadastroInput,
  UpdatePortaisInput,
} from '../interfaces/empresa_config_interface.js';
import { LOGO_ALLOWED_MIME_TYPES } from '../schemas/empresa_config_schema.js';
import { empresaConfigRepository } from '../repositories/empresa_config_repository.js';

function isS3Configured(): boolean {
  return Boolean(
    getS3BucketName() &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY,
  );
}

export class EmpresaConfigService {
  /** Garante registro único da empresa (singleton lógico). */
  async ensureDefault(): Promise<EmpresaConfigAttributes> {
    const existing = await empresaConfigRepository.findFirst();
    if (existing) return existing;
    return empresaConfigRepository.createDefault();
  }

  async getConfig(): Promise<EmpresaConfigAttributes> {
    return this.ensureDefault();
  }

  async getEmpresaPublic(): Promise<EmpresaConfigPublic> {
    await this.ensureDefault();
    const config = await empresaConfigRepository.findFirstPublic();
    if (!config) {
      throw new AppError(500, 'Falha ao carregar configuração da empresa');
    }
    return config;
  }

  async updateEmpresa(data: UpdateEmpresaDadosInput): Promise<EmpresaConfigPublic> {
    const current = await this.getEmpresaPublic();

    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    const updated = await sequelize.transaction((transaction) =>
      empresaConfigRepository.updateDados(current.id, current, data, transaction),
    );

    if (!updated) {
      throw new AppError(500, 'Falha ao atualizar configuração da empresa');
    }

    return updated;
  }

  async uploadLogo(file: MulterMemoryFile): Promise<EmpresaConfigPublic> {
    if (!isS3Configured()) {
      throw new AppError(
        503,
        'Armazenamento S3 não configurado — defina AWS_BUCKET_NAME e credenciais AWS',
      );
    }

    const allowedMimes = new Set<string>(LOGO_ALLOWED_MIME_TYPES);
    if (!allowedMimes.has(file.mimetype)) {
      throw new AppError(400, 'Logo deve ser PNG, JPEG, WebP ou SVG');
    }

    const current = await this.getEmpresaPublic();
    const upload = await uploadToS3(file, StorageFolders.empresa);

    try {
      const updated = await sequelize.transaction(async (transaction) => {
        const result = await empresaConfigRepository.updateLogoUrl(
          current.id,
          upload.url,
          transaction,
        );
        if (!result) {
          throw new AppError(500, 'Falha ao salvar URL do logo');
        }
        return result;
      });

      if (current.logo_url) {
        try {
          await deleteFromS3(current.logo_url);
        } catch {
          // Logo antigo pode já ter sido removido — não bloqueia a operação
        }
      }

      return updated;
    } catch (error) {
      try {
        await deleteFromS3(upload.url);
      } catch {
        // rollback best-effort do upload órfão
      }
      throw error;
    }
  }

  async getAutocadastroFlags(): Promise<AutocadastroFlags> {
    const config = await this.getConfig();
    return {
      autocadastro_cliente_ativo: config.autocadastro_cliente_ativo,
      autocadastro_fornecedor_ativo: config.autocadastro_fornecedor_ativo,
      autocadastro_membro_ativo: config.autocadastro_membro_ativo,
    };
  }

  async getPortalFlags(): Promise<PortalFlags> {
    const config = await this.getConfig();
    return {
      portal_cliente_habilitado: config.portal_cliente_habilitado,
      portal_fornecedor_habilitado: config.portal_fornecedor_habilitado,
    };
  }

  async updateAutocadastro(data: UpdateAutocadastroInput): Promise<AutocadastroFlags> {
    const config = await this.getConfig();
    const updated = await empresaConfigRepository.updateFlags(config.id, data);
    if (!updated) {
      throw new AppError(500, 'Falha ao atualizar regras de auto-cadastro');
    }
    return {
      autocadastro_cliente_ativo: updated.autocadastro_cliente_ativo,
      autocadastro_fornecedor_ativo: updated.autocadastro_fornecedor_ativo,
      autocadastro_membro_ativo: updated.autocadastro_membro_ativo,
    };
  }

  async updatePortais(data: UpdatePortaisInput): Promise<PortalFlags> {
    const config = await this.getConfig();
    const updated = await empresaConfigRepository.updateFlags(config.id, data);
    if (!updated) {
      throw new AppError(500, 'Falha ao atualizar configuração de portais');
    }
    return {
      portal_cliente_habilitado: updated.portal_cliente_habilitado,
      portal_fornecedor_habilitado: updated.portal_fornecedor_habilitado,
    };
  }

  /** Resolução do `ativo` inicial no auto-cadastro (RF072). */
  async resolveAutocadastroAtivo(
    perfil: 'cliente' | 'fornecedor' | 'membro',
  ): Promise<boolean> {
    const flags = await this.getAutocadastroFlags();
    switch (perfil) {
      case 'cliente':
        return flags.autocadastro_cliente_ativo;
      case 'fornecedor':
        return flags.autocadastro_fornecedor_ativo;
      case 'membro':
        return flags.autocadastro_membro_ativo;
    }
  }

  private async assertEnderecoExists(enderecoId: number): Promise<void> {
    const endereco = await enderecoRepository.findById(enderecoId);
    if (!endereco) {
      throw new AppError(404, 'Endereço não encontrado');
    }
  }
}

export const empresaConfigService = new EmpresaConfigService();
