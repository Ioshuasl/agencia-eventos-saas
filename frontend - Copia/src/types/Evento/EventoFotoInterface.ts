// Define a estrutura do objeto 'promotora' aninhado
interface FotoPromotoraInfo {
    id: number;
    nome: string;
}

export interface EventoFotoInterface {
    id: number;
    evento_id: number;
    url_foto: string;
    promotora_id_upload: number | null;
    data_upload: Date;
    // --- NOVA PROPRIEDADE ---
    // Objeto aninhado com informações da promotora, se houver
    promotora?: FotoPromotoraInfo | null; 
}