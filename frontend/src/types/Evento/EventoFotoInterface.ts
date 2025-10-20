export interface EventoFotoInterface {
    id: number;
    evento_id: number;
    url_foto: string;
    promotora_id_upload: number | null;
    data_upload: Date;
}