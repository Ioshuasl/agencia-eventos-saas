export const AUTOCADASTRO_PERFIL = {
  CLIENTE: 'cliente',
  FORNECEDOR: 'fornecedor',
  MEMBRO: 'membro',
} as const;

export type AutocadastroPerfil =
  (typeof AUTOCADASTRO_PERFIL)[keyof typeof AUTOCADASTRO_PERFIL];

export const AUTOCADASTRO_PERFIL_VALUES = Object.values(AUTOCADASTRO_PERFIL) as [
  AutocadastroPerfil,
  ...AutocadastroPerfil[],
];
