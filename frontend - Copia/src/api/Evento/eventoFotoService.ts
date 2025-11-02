import api from "../api";
import type { EventoFotoInterface } from "@/types/Evento/EventoFotoInterface";

/**
 * Faz o upload de fotos.
 * Rota: POST /api/eventos/:eventoId/fotos
 */
export const uploadFotosEvento = async (
    eventoId: number,
    fotos: File[]
): Promise<EventoFotoInterface[]> => {
    const formData = new FormData();
    fotos.forEach(foto => { formData.append('fotos', foto); });
    const response = await api.post(
        `/eventos/${eventoId}/fotos`, 
        formData,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }
    );
    return response.data;
};

/**
 * Deleta UMA foto.
 * Rota: DELETE /api/fotos/:fotoId
 */
export const deleteFotoEvento = async (
    fotoId: number
): Promise<{ message: string }> => {
    const response = await api.delete(`/fotos/${fotoId}`);
    return response.data;
};

/**
 * Deleta VÁRIAS fotos.
 * Rota: DELETE /api/fotos
 */
export const deleteFotosEvento = async (
    fotoIds: number[]
): Promise<{ message: string }> => {
    const response = await api.delete('/fotos', { data: { fotoIds: fotoIds } });
    return response.data;
};

// --- FUNÇÃO AUXILIAR PARA DOWNLOAD ---
/**
 * Tenta extrair o nome do arquivo do cabeçalho Content-Disposition.
 * Exemplo: attachment; filename="nome-do-arquivo.jpg" -> "nome-do-arquivo.jpg"
 */
const getFilenameFromContentDisposition = (contentDisposition: string | undefined): string | null => {
    if (!contentDisposition) return null;
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
    return filenameMatch ? filenameMatch[1] : null;
}

// --- NOVA FUNÇÃO: BAIXAR UMA FOTO ---
/**
 * Baixa UMA foto específica.
 * Rota: GET /api/fotos/:fotoId/download
 * @param fotoId O ID da foto.
 * @param originalFilename Nome original para usar como fallback.
 */
export const downloadFoto = async (fotoId: number, originalFilename = `foto-${fotoId}.jpg`): Promise<void> => {
    const response = await api.get(`/fotos/${fotoId}/download`, {
        responseType: 'blob', // Importante: espera um arquivo binário
    });

    const blob = new Blob([response.data], { type: response.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    // Tenta obter o nome do cabeçalho, senão usa o fallback
    const filename = getFilenameFromContentDisposition(response.headers['content-disposition']) || originalFilename;
    link.setAttribute('download', filename);

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url); // Libera memória
};

// --- NOVA FUNÇÃO: BAIXAR SELECIONADAS (ZIP) ---
/**
 * Baixa um arquivo ZIP contendo as fotos selecionadas.
 * Rota: POST /api/fotos/download-zip
 * @param fotoIds Array com os IDs das fotos.
 */
export const downloadFotosSelecionadasZip = async (fotoIds: number[]): Promise<void> => {
    const response = await api.post('/fotos/download-zip', 
        { fotoIds: fotoIds }, // Envia IDs no corpo
        { responseType: 'blob' }
    );

    const blob = new Blob([response.data], { type: response.headers['content-type'] }); // Geralmente 'application/zip'
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    // Tenta obter o nome do cabeçalho, senão usa um nome padrão
    const filename = getFilenameFromContentDisposition(response.headers['content-disposition']) || `fotos-selecionadas.zip`;
    link.setAttribute('download', filename);

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};

// --- NOVA FUNÇÃO: BAIXAR TODAS DO EVENTO (ZIP) ---
/**
 * Baixa um arquivo ZIP contendo todas as fotos de um evento.
 * Rota: POST /api/eventos/:eventoId/fotos/download-zip
 * @param eventoId O ID do evento.
 */
export const downloadTodasFotosEventoZip = async (eventoId: number): Promise<void> => {
    const response = await api.post(`/eventos/${eventoId}/fotos/download-zip`, 
        {}, // Corpo vazio, ID vai na URL
        { responseType: 'blob' }
    );

    const blob = new Blob([response.data], { type: response.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    // Tenta obter o nome do cabeçalho, senão usa um nome padrão
    const filename = getFilenameFromContentDisposition(response.headers['content-disposition']) || `evento-${eventoId}-fotos.zip`;
    link.setAttribute('download', filename);

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};