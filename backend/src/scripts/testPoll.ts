import { EvolutionService, IPollOptions } from '../services/EvolutionService';
import * as dotenv from 'dotenv';

// Carrega as variáveis do .env (URL e API KEY)
dotenv.config();

async function runTest() {
  const evolutionService = new EvolutionService();
  
  // Nome da instância que você criou na Evolution API
  const instanceName = "Teste Teste"; 
  
  const numeroDestino = "5562984883324";

  const pollData: IPollOptions = {
    name: "Confirmação de Escala - Oppus Eventos",
    selectableCount: 1, // Apenas uma opção pode ser selecionada
    values: [
      "Confirmar Presença ✅",
      "Recusar Convite ❌",
      "Tenho Dúvidas ❓"
    ]
  };

  console.log(`🚀 Iniciando teste de envio de enquete para ${numeroDestino}...`);

  try {
    await evolutionService.sendPoll(instanceName, numeroDestino, pollData);
    console.log("✅ Enquete enviada com sucesso! Verifique o console da Evolution e o seu WhatsApp.");
  } catch (error) {
    console.error("❌ Falha no teste de envio:", error);
  }
}

runTest();