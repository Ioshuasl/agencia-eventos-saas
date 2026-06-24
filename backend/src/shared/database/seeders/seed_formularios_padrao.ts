import {
  FORMULARIO_PADRAO_CATALOG,
} from '../../../modules/formularios/catalog/formulario_padrao_catalog.js';
import { FormField } from '../../../modules/formularios/models/form_field_model.js';
import { FormTemplate } from '../../../modules/formularios/models/form_template_model.js';

/** Seed idempotente dos 3 templates padrão do sistema (RF022). */
export async function seedFormulariosPadrao(): Promise<void> {
  if (process.env.SEED_FORMULARIOS_PADRAO === 'false') return;

  for (const entry of FORMULARIO_PADRAO_CATALOG) {
    let template = await FormTemplate.findOne({
      where: { nome: entry.nome, tipo: entry.tipo },
    });

    if (!template) {
      template = await FormTemplate.create({
        nome: entry.nome,
        tipo: entry.tipo,
        ativo: true,
      });
    }

    const templateId = template.get('id') as number;
    const fieldCount = await FormField.count({ where: { template_id: templateId } });

    if (fieldCount === 0 && entry.campos.length > 0) {
      await FormField.bulkCreate(
        entry.campos.map((field) => ({
          template_id: templateId,
          label: field.label.trim(),
          tipo: field.tipo,
          obrigatorio: field.obrigatorio ?? false,
          ordem: field.ordem,
        })),
      );
    }
  }
}
