import type { ExportDataset } from '../enum/index.js';

export interface ExportCsvFilters {
  dataset: ExportDataset;
  evento_id?: number;
  user_id?: number;
  data_inicio?: string;
  data_fim?: string;
  template_tipo?: string;
  tipo?: string;
  status?: string;
}

export interface ExportCsvResult {
  filename: string;
  content: string;
}
