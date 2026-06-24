import type { Request, Response, NextFunction } from 'express';
import { pdfRelatorioBodySchema } from '../schemas/pdf_relatorio_schema.js';
import { pdfRelatorioService } from '../services/pdf_relatorio_service.js';

export class PdfRelatorioController {
  export = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = pdfRelatorioBodySchema.parse(req.body);
      const result = await pdfRelatorioService.generate(body);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.status(200).send(result.buffer);
    } catch (error) {
      next(error);
    }
  };
}

export const pdfRelatorioController = new PdfRelatorioController();
