import { useState } from "react";
import { Settings, MessageCircle, Hash, Smartphone } from "lucide-react";
import SequenciasTab from "./components/SequenciasTab";
import NotificacoesTab from "./components/NotificacoesTab";
import IntegracaoEvolutionApiTab from "./components/IntegracaoEvolutionApiTab";

type TabOption = 'notificacoes' | 'instancias' | 'sequencias';

const ConfiguracoesPage = () => {
  const [activeTab, setActiveTab] = useState<TabOption>('notificacoes');

  // Configuração das abas para renderização dinâmica
  const tabs = [
    { id: 'notificacoes', label: 'Destinatários', icon: MessageCircle },
    { id: 'instancias', label: 'Integração Evolution API', icon: Smartphone },
    { id: 'sequencias', label: 'Sequências Numéricas', icon: Hash },
  ] as const;

  return (
    <div className="container mx-auto px-4 py-6 md:p-8 max-w-7xl animate-in fade-in duration-500">
      <title>Configurações</title>

      {/* Header Responsivo */}
      <header className="mb-6 md:mb-8 border-b border-gray-100 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 bg-red-50 rounded-xl shrink-0">
             <Settings className="w-6 h-6 md:w-8 md:h-8 text-[#e30613]" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight leading-tight">
            Configurações do Sistema
          </h1>
        </div>
        <p className="text-sm md:text-base text-gray-500 pl-1 max-w-2xl">
          Central de controle para integrações, automações de mensagens e parâmetros numéricos da plataforma.
        </p>
      </header>

      {/* Navegação Responsiva (Segmented Control) */}
      <nav className="flex flex-col sm:flex-row bg-gray-100/80 p-1.5 rounded-xl gap-1.5 mb-8">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex-1 flex items-center justify-center gap-2.5 px-4 py-3 sm:py-2.5 rounded-lg text-sm font-medium transition-all duration-200 select-none
                ${isActive 
                  ? 'bg-white text-[#e30613] shadow-sm ring-1 ring-black/5 font-semibold' 
                  : 'text-gray-500 hover:text-gray-900 hover:bg-white/60'
                }
              `}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#e30613]' : 'text-gray-400'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Área de Conteúdo */}
      <main className="min-h-[400px]">
        {activeTab === 'notificacoes' && <NotificacoesTab />}
        {activeTab === 'instancias' && <IntegracaoEvolutionApiTab />}
        {activeTab === 'sequencias' && <SequenciasTab />}
      </main>
    </div>
  );
};

export default ConfiguracoesPage;