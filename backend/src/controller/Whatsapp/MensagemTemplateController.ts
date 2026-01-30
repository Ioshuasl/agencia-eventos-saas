import { Request, Response } from 'express';
import MensagemTemplate from '../../models/Whatsapp/MensagemTemplateModels';
import { NOTIFICATION_DEFINITIONS } from '../../config/NotificationDefinitions';

export class MensagemTemplateController {

  async getVariables(req: Request, res: Response) {
    try {
      // Retorna o objeto JSON direto.
      // O frontend vai receber exatamente o que ele precisa para montar o editor.
      return res.json(NOTIFICATION_DEFINITIONS);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar definições de variáveis.' });
    }
  }
  
  // Lista templates. Se passar ?tipo=X, traz todas as variantes daquele tipo.
  async index(req: Request, res: Response) {
    // CORREÇÃO: Receber também a variante da query
    const { tipo, variante } = req.query; 
    const where: any = {};
    
    if (tipo) where.tipo = tipo;
    // CORREÇÃO: Aplicar filtro de variante se existir
    if (variante) where.variante = variante; 

    try {
      const templates = await MensagemTemplate.findAll({ 
        where,
        order: [['tipo', 'ASC'], ['variante', 'ASC']]
      });
      return res.json(templates);
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao listar templates.' });
    }
  }

  // Upsert (Cria ou Atualiza baseado em Tipo + Variante)
  async storeOrUpdate(req: Request, res: Response) {
    const { tipo, variante, nome, conteudo, ativo } = req.body;

    // Variante default é 'padrao' se não for enviada
    const varianteFinal = variante || 'padrao';

    if (!tipo || !conteudo) {
      return res.status(400).json({ error: 'Tipo e Conteúdo são obrigatórios.' });
    }

    try {
      const templateExistente = await MensagemTemplate.findOne({ 
        where: { tipo, variante: varianteFinal } 
      });

      if (templateExistente) {
        await templateExistente.update({ nome, conteudo, ativo });
        return res.json(templateExistente);
      } else {
        const novo = await MensagemTemplate.create({ 
          tipo, 
          variante: varianteFinal, 
          nome: nome || `${tipo} - ${varianteFinal}`, 
          conteudo, 
          ativo: true 
        });
        return res.status(201).json(novo);
      }
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao salvar template.' });
    }
  }
}