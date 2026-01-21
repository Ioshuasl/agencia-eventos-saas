import { type UsuarioInterface } from "../../../../types/Usuario/UsuarioInterface"; 
import { 
  PencilIcon, 
  TrashIcon, 
  User, 
  Mail, 
  ShieldAlert, 
  Phone
} from "lucide-react"; 

interface UsuarioListProps {
  usuarios: UsuarioInterface[]; 
  onEdit: (usuario: UsuarioInterface) => void; 
  onDelete: (id: number) => void; 
}

const UsuarioList = ({ usuarios, onEdit, onDelete }: UsuarioListProps) => { 
  
  if (usuarios.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-xl border border-dashed border-gray-300 text-center">
            <div className="bg-gray-50 p-3 rounded-full mb-3">
                <User className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">Nenhum usuário encontrado</h3>
            <p className="mt-1 text-sm text-gray-500">Cadastre um novo usuário para começar.</p>
        </div>
    );
  }

  return (
    <div className="space-y-3">
      
      {/* HEADER DESKTOP */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
         <div className="col-span-4">Identificação</div>
         <div className="col-span-4">Contato / Email</div>
         <div className="col-span-2">Acesso</div>
         <div className="col-span-2 text-right">Ações</div>
      </div>

      {/* LISTA DE CARDS */}
      <div className="flex flex-col gap-3">
        {usuarios.map((usuario) => (
          <div 
            key={usuario.id} 
            onClick={() => onEdit(usuario)}
            className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-200 cursor-pointer"
          >
             <div className="grid grid-cols-1 md:grid-cols-12 gap-y-3 md:gap-4 items-center">
                
                {/* 1. Nome e Username */}
                <div className="md:col-span-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center text-[#e30613] font-bold text-sm">
                      {usuario.nome.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col min-w-0">
                        <h3 className="font-semibold text-gray-900 group-hover:text-[#e30613] transition-colors truncate text-base">
                          {usuario.nome}
                        </h3>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                           @{usuario.username}
                        </span>
                    </div>
                </div>

                {/* 2. Email e Telefone */}
                <div className="md:col-span-4 flex flex-col justify-center gap-1">
                     <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Mail size={14} className="text-gray-400 shrink-0"/>
                        <span className="truncate">{usuario.email}</span>
                     </div>
                     <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Phone size={12} className="text-gray-400 shrink-0"/>
                        <span className="truncate">{usuario.numero_telefone || 'Sem telefone'}</span>
                     </div>
                </div>

                {/* 3. Permissões (Resumo) */}
                <div className="md:col-span-2 flex items-center">
                     <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-100 text-blue-700 text-xs font-medium">
                        <ShieldAlert size={12} />
                        <span>{usuario.permissoes?.length || 0} Permissões</span>
                     </div>
                </div>

                {/* 4. Ações */}
                <div className="md:col-span-2 flex items-center justify-end gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 mt-2 md:mt-0">
                    <button 
                        onClick={(e) => { e.stopPropagation(); onEdit(usuario); }}
                        className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Editar"
                    >
                        <PencilIcon size={16} />
                    </button>
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDelete(usuario.id); }}
                        className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                        title="Excluir"
                    >
                        <TrashIcon size={16} />
                    </button>
                </div>

             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UsuarioList;