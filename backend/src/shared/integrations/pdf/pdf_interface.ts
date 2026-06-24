export interface HtmlToPdfMargin {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
}

export interface HtmlToPdfInput {
  html: string;
  format?: 'A4' | 'Letter';
  margin?: HtmlToPdfMargin;
}

export interface HtmlToPdfResult {
  buffer: Buffer;
}
