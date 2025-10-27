import api from "../api";
import type { EventoFotoInterface } from "@/types/Evento/EventoFotoInterface";

/**
 * Faz o upload de uma ou mais fotos para um evento específico.
 * Esta função lida com a criação de 'FormData' para enviar arquivos.
 * Corresponde à rota: POST /api/eventos/:eventoId/fotos
 * @param eventoId O ID do evento para o qual as fotos estão sendo enviadas.
 * @param fotos Um array de objetos File (geralmente obtidos de um <input type="file">).
 * @returns Uma Promise que resolve com um array de objetos EventoFotoInterface,
 * representando as fotos que foram salvas no banco de dados.
 */
export const uploadFotosEvento = async (
    eventoId: number,
    fotos: File[]
): Promise<EventoFotoInterface[]> => {
    // 1. É necessário criar um objeto FormData para enviar arquivos via HTTP.
    const formData = new FormData();

    // 2. Anexamos cada arquivo ao FormData.
    // O nome do campo ('fotos') deve ser exatamente o mesmo esperado 
    // pelo middleware Multer no backend: `upload.array('fotos', 10)`.
    fotos.forEach(foto => {
        formData.append('fotos', foto);
    });

    // 3. Fazemos a requisição POST para a API.
    // O Axios define automaticamente o 'Content-Type' como 'multipart/form-data'
    // ao enviar um FormData.
    const response = await api.post(
        `/eventos/${eventoId}/fotos`, // Endpoint correto
        formData
    );

    return response.data;
};