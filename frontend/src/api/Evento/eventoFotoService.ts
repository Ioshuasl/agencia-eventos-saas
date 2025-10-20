import api from "../api";
import type { EventoFotoInterface } from "@/types/Evento/EventoFotoInterface";

/**
 * Faz o upload de uma ou mais fotos para um evento específico.
 * Esta função lida com a criação de 'FormData' para enviar arquivos.
 * * Corresponde à rota: POST /api/eventos/:eventoId/fotos [cite: EventoFotoRoutes.ts]
 * * @param eventoId O ID do evento para o qual as fotos estão sendo enviadas.
 * @param fotos Um array de objetos File (geralmente obtidos de um <input type="file">).
 * @returns Uma Promise que resolve com um array de objetos EventoFotoInterface,
 * representando as fotos que foram salvas no banco de dados.
 */
export const uploadFotosEvento = async (
    eventoId: number,
    fotos: File[]
): Promise<EventoFotoInterface[]> => {
    // 1. É necessário criar um objeto FormData para enviar arquivos via HTTP.
    // Um payload JSON comum não funciona para uploads de arquivo.
    const formData = new FormData();

    // 2. Anexamos cada arquivo ao FormData.
    // O nome do campo ('fotos') deve ser exatamente o mesmo esperado 
    // pelo middleware Multer no backend. No seu caso, é 'fotos' por causa
    // da linha `upload.array('fotos', 10)`. [cite: EventoFotoRoutes.ts]
    fotos.forEach(foto => {
        formData.append('fotos', foto);
    });

    // 3. Fazemos a requisição POST para a API.
    // Quando o Axios recebe um objeto FormData como corpo da requisição,
    // ele automaticamente define o cabeçalho 'Content-Type' correto
    // como 'multipart/form-data', que é essencial para o upload.
    const response = await api.post(
        `/eventos/${eventoId}/fotos`,
        formData
    );

    return response.data;
};
