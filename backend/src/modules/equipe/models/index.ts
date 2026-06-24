import { EventoMembro } from '../../eventos/models/evento_membro_model.js';
import { Membro } from '../../users/models/membro_model.js';
import { FormVersion } from '../../formularios/models/form_version_model.js';
import { Diaria } from './diaria_model.js';
import { Ponto } from './ponto_model.js';
import { Funcao } from './funcao_model.js';
import { MembroTag } from './membro_tag_model.js';
import { MembroTagVinculo } from './membro_tag_vinculo_model.js';
import { MembroFoto } from './membro_foto_model.js';

export function associateEquipeModels(): void {
  Funcao.hasMany(Membro, { foreignKey: 'funcao_padrao_id', as: 'membros_padrao' });
  Membro.belongsTo(Funcao, { foreignKey: 'funcao_padrao_id', as: 'funcao_padrao' });

  Membro.belongsToMany(MembroTag, {
    through: MembroTagVinculo,
    foreignKey: 'membro_id',
    otherKey: 'tag_id',
    as: 'tags',
  });
  MembroTag.belongsToMany(Membro, {
    through: MembroTagVinculo,
    foreignKey: 'tag_id',
    otherKey: 'membro_id',
    as: 'membros',
  });

  EventoMembro.hasMany(Diaria, { foreignKey: 'evento_membro_id', as: 'diarias' });
  Diaria.belongsTo(EventoMembro, { foreignKey: 'evento_membro_id', as: 'evento_membro' });

  Diaria.hasMany(Ponto, { foreignKey: 'diaria_id', as: 'pontos' });
  Ponto.belongsTo(Diaria, { foreignKey: 'diaria_id', as: 'diaria' });
  Ponto.belongsTo(FormVersion, { foreignKey: 'form_version_id', as: 'form_version' });

  Membro.hasMany(MembroFoto, { foreignKey: 'membro_id', as: 'fotos_cadastro' });
  MembroFoto.belongsTo(Membro, { foreignKey: 'membro_id', as: 'membro' });
}

associateEquipeModels();

export { Diaria, Funcao, MembroFoto, MembroTag, MembroTagVinculo, Ponto };
