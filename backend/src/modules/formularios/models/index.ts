import { FormField } from './form_field_model.js';
import { FormResponseItem } from './form_response_item_model.js';
import { FormResponse } from './form_response_model.js';
import { FormTemplate } from './form_template_model.js';
import { FormVersionField } from './form_version_field_model.js';
import { FormVersion } from './form_version_model.js';

export function associateFormulariosModels(): void {
  FormTemplate.hasMany(FormField, {
    foreignKey: 'template_id',
    as: 'campos',
    onDelete: 'CASCADE',
  });
  FormField.belongsTo(FormTemplate, {
    foreignKey: 'template_id',
    as: 'template',
  });

  FormTemplate.hasMany(FormVersion, {
    foreignKey: 'template_id',
    as: 'versoes',
    onDelete: 'CASCADE',
  });
  FormVersion.belongsTo(FormTemplate, {
    foreignKey: 'template_id',
    as: 'template',
  });

  FormVersion.hasMany(FormVersionField, {
    foreignKey: 'form_version_id',
    as: 'campos',
    onDelete: 'CASCADE',
  });
  FormVersionField.belongsTo(FormVersion, {
    foreignKey: 'form_version_id',
    as: 'versao',
  });

  FormVersion.hasMany(FormResponse, {
    foreignKey: 'form_version_id',
    as: 'respostas',
    onDelete: 'RESTRICT',
  });
  FormResponse.belongsTo(FormVersion, {
    foreignKey: 'form_version_id',
    as: 'versao',
  });

  FormResponse.hasMany(FormResponseItem, {
    foreignKey: 'response_id',
    as: 'itens',
    onDelete: 'CASCADE',
  });
  FormResponseItem.belongsTo(FormResponse, {
    foreignKey: 'response_id',
    as: 'resposta',
  });

  FormVersionField.hasMany(FormResponseItem, {
    foreignKey: 'field_id',
    as: 'itens_resposta',
    onDelete: 'RESTRICT',
  });
  FormResponseItem.belongsTo(FormVersionField, {
    foreignKey: 'field_id',
    as: 'campo',
  });
}

associateFormulariosModels();

export { FormField, FormResponse, FormResponseItem, FormTemplate, FormVersion, FormVersionField };
