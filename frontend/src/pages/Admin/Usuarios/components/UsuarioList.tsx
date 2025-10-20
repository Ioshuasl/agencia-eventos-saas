import { type UsuarioInterface } from "../../../../types/Usuario/UsuarioInterface";
import { PencilIcon, TrashIcon } from "lucide-react";

interface UsuarioListProps {
  usuarios: UsuarioInterface[];
  onEdit: (usuario: UsuarioInterface) => void;
  onDelete: (id: number) => void;
}

const UsuarioList = ({ usuarios, onEdit, onDelete }: UsuarioListProps) => {
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Username</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">CPF</th>
              <th className="relative px-6 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {usuarios.length > 0 ? (
              usuarios.map((usuario) => (
                <tr key={usuario.id} className="hover:bg-gray-50 transition-all duration-200">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{usuario.nome}</td> 
                  <td className="px-6 py-4 text-sm text-gray-500">{usuario.username}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{usuario.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{usuario.cpf || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-right font-medium space-x-4">
                    <button
                      onClick={() => onEdit(usuario)}
                      className="text-gray-500 hover:text-gray-600 transition-colors duration-200"
                      aria-label={`Editar usuário ${usuario.nome}`}
                    >
                      <PencilIcon className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => onDelete(usuario.id)}
                      className="text-red-600 hover:text-red-800 transition-colors duration-200"
                      aria-label={`Excluir usuário ${usuario.nome}`}
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">
                  Nenhum usuário encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsuarioList;