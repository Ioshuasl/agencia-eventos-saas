import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, MessageCircle, Hash } from "lucide-react";
import SequenciasTab from "./components/SequenciasTab";
import NotificacoesTab from "./components/NotificacoesTab";

const ConfiguracoesPage = () => {
  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Settings className="w-8 h-8 text-[#e30613]" />
          Configurações do Sistema
        </h1>
        <p className="text-gray-500 mt-2">
          Gerencie sequências, notificações e parâmetros gerais da plataforma Oppus.
        </p>
      </header>

      <Tabs defaultValue="notificacoes" className="w-full">
        <TabsList className="w-full justify-start bg-gray-100 p-1 mb-6 rounded-lg h-auto">
          <TabsTrigger 
            value="notificacoes"
            className="flex items-center gap-2 px-6 py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-[#e30613]"
          >
            <MessageCircle className="w-4 h-4" />
            Notificações WhatsApp
          </TabsTrigger>
          
          <TabsTrigger 
            value="sequencias"
            className="flex items-center gap-2 px-6 py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-[#e30613]"
          >
            <Hash className="w-4 h-4" />
            Sequências Numéricas
          </TabsTrigger>
          
          {/* Futuro: Instancias */}
          <TabsTrigger value="instancias" disabled className="flex items-center gap-2 px-6 py-2 opacity-50 cursor-not-allowed">
            Integração Evolution (Em breve)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="notificacoes" className="outline-none">
          <NotificacoesTab />
        </TabsContent>

        <TabsContent value="sequencias" className="outline-none">
          <SequenciasTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ConfiguracoesPage;