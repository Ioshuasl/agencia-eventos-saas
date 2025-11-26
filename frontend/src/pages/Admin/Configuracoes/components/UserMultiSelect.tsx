import { useState } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList, // Importante para limitar altura
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { type UsuarioInterface } from "@/types/Usuario/UsuarioInterface";

interface UserMultiSelectProps {
  allUsers: UsuarioInterface[];
  selectedUserIds: number[];
  onUpdate: (newIds: number[]) => Promise<void>;
  isLoading?: boolean;
}

export function UserMultiSelect({ 
  allUsers, 
  selectedUserIds, 
  onUpdate,
  isLoading = false 
}: UserMultiSelectProps) {
  const [open, setOpen] = useState(false);

  // Manipula a seleção localmente antes de enviar
  const handleSelect = (userId: number) => {
    const isSelected = selectedUserIds.includes(userId);
    let newIds: number[];

    if (isSelected) {
      newIds = selectedUserIds.filter((id) => id !== userId);
    } else {
      newIds = [...selectedUserIds, userId];
    }

    // Chama a função do pai para atualizar (API)
    onUpdate(newIds);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={isLoading}
          className="w-full justify-between h-auto min-h-[40px] py-2 bg-white border-gray-300"
        >
          {isLoading ? (
            <div className="flex items-center gap-2 text-gray-500">
               <Loader2 className="w-4 h-4 animate-spin" />
               Salvando...
            </div>
          ) : (
             <div className="flex flex-wrap gap-1 items-center text-left">
                {selectedUserIds.length === 0 && <span className="text-gray-500 font-normal">Nenhum usuário</span>}
                
                {selectedUserIds.length > 0 && (
                   <div className="flex flex-wrap gap-1">
                      <Badge variant="secondary" className="bg-gray-100 text-gray-700 hover:bg-gray-200">
                        {selectedUserIds.length} selecionado{selectedUserIds.length > 1 ? 's' : ''}
                      </Badge>
                   </div>
                )}
             </div>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0 bg-white border-gray-300" align="start">
        <Command>
          <CommandInput placeholder="Buscar usuário..." />
          <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
          <CommandList>
            <CommandGroup>
              {allUsers.map((user) => {
                const isSelected = selectedUserIds.includes(user.id);
                return (
                  <CommandItem
                    key={user.id}
                    value={user.nome} // Usa o nome para a busca do Command
                    onSelect={() => handleSelect(user.id)}
                    className="cursor-pointer"
                  >
                    <div
                      className={cn(
                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-gray-300",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "opacity-50 [&_svg]:invisible"
                      )}
                    >
                      <Check className={cn("h-4 w-4")} />
                    </div>
                    <div className="flex flex-col">
                      <span>{user.nome}</span>
                      <span className="text-xs text-muted-foreground">
                        {user.username}
                      </span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}