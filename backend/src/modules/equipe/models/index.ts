import { Membro } from '../../users/models/membro_model.js';
import { Funcao } from './funcao_model.js';
import { MembroTag } from './membro_tag_model.js';
import { MembroTagVinculo } from './membro_tag_vinculo_model.js';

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
}

associateEquipeModels();

export { Funcao, MembroTag, MembroTagVinculo };
