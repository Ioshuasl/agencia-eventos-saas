export const EXPORT_DATASET = {
  FORMULARIOS: 'formularios',
  FINANCEIRO: 'financeiro',
} as const;

export type ExportDataset = (typeof EXPORT_DATASET)[keyof typeof EXPORT_DATASET];

export const EXPORT_DATASET_VALUES = Object.values(EXPORT_DATASET) as [
  ExportDataset,
  ...ExportDataset[],
];
