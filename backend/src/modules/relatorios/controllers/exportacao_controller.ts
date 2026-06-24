import type { Request, Response, NextFunction } from 'express';
import { exportCsvQuerySchema } from '../schemas/exportacao_schema.js';
import { exportacaoService } from '../services/exportacao_service.js';

export class ExportacaoController {
  export = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = exportCsvQuerySchema.parse(req.query);
      const result = await exportacaoService.exportCsv(query);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.status(200).send(result.content);
    } catch (error) {
      next(error);
    }
  };
}

export const exportacaoController = new ExportacaoController();
