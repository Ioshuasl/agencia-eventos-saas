import { Outlet } from "react-router-dom";
import Sidebar from "../components/ui/Sidebar";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";

const AdminLayout = () => {
  return (
    <ResizablePanelGroup 
      direction="horizontal" 
      className="h-screen w-full"
    >
      <ResizablePanel
        defaultSize={18} // Tamanho inicial (ex: 18% da tela)
        minSize={15}       // Tamanho mínimo (ex: 15%)
        maxSize={25}       // Tamanho máximo (ex: 25%)
        className="min-w-[250px]" // Garante uma largura mínima em pixels
      >
        <Sidebar />
      </ResizablePanel>

      {/* ✅ Alça de redimensionamento */}
      <ResizableHandle /> 

      {/* ✅ Painel do Conteúdo Principal */}
      <ResizablePanel 
        defaultSize={82} 
        className="overflow-y-auto" // Controla o scroll principal
      >
        <main className="p-4"> 
          <Outlet />
        </main>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
};

export default AdminLayout;