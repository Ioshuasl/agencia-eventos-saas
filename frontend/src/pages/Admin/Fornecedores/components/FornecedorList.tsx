import { type FornecedorInterface } from "../../../../types/Fornecedor/FornecedorInterface";
import { PencilIcon, TrashIcon } from "lucide-react";

// Define as propriedades que o componente espera receber
interface FornecedorListProps {
  fornecedores: FornecedorInterface[];
  onEdit: (fornecedor: FornecedorInterface) => void;
  onDelete: (id: number) => void;
}

const FornecedorList = ({ fornecedores, onEdit, onDelete }: FornecedorListProps) => {
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">CNPJ</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Telefone</th>
              <th className="relative px-6 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {fornecedores.length > 0 ? (
              fornecedores.map((fornecedor) => (
                <tr key={fornecedor.id} className="hover:bg-gray-50 transition-all duration-200">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{fornecedor.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.cnpj}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.telefone}</td>
                  <td className="px-6 py-4 text-sm text-right font-medium space-x-4">
                    <button
                      onClick={() => onEdit(fornecedor)}
                      className="text-gray-500 hover:text-gray-600 transition-colors duration-200"
                      aria-label={`Editar fornecedor ${fornecedor.nome}`}
                    >
                      <PencilIcon className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => onDelete(fornecedor.id)}
                      className="text-red-600 hover:text-red-800 transition-colors duration-200"
                      aria-label={`Excluir fornecedor ${fornecedor.nome}`}
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">
                  Nenhum fornecedor encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FornecedorList;
