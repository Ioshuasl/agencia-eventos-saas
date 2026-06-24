import { Evento } from '../../eventos/models/evento_model.js';

import { User } from '../../users/models/user_model.js';

import { ChecklistItem } from './checklist_item_model.js';

import { Checklist } from './checklist_model.js';



export function associateChecklistModels(): void {

  Evento.hasMany(Checklist, {

    foreignKey: 'evento_id',

    as: 'checklists',

    onDelete: 'CASCADE',

  });

  Checklist.belongsTo(Evento, {

    foreignKey: 'evento_id',

    as: 'evento',

  });



  Checklist.hasMany(ChecklistItem, {

    foreignKey: 'checklist_id',

    as: 'itens',

    onDelete: 'CASCADE',

  });

  ChecklistItem.belongsTo(Checklist, {

    foreignKey: 'checklist_id',

    as: 'checklist',

  });



  ChecklistItem.belongsTo(User, {

    foreignKey: 'concluido_por',

    as: 'concluido_por_user',

  });

}



associateChecklistModels();



export { Checklist, ChecklistItem };


