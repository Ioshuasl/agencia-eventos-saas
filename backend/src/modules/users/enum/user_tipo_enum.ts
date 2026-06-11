export const USER_TIPO = {
  ADMIN: 'ADMIN',
  MEMBRO: 'MEMBRO',
  CLIENTE: 'CLIENTE',
  FORNECEDOR: 'FORNECEDOR',
} as const;

export type UserTipo = (typeof USER_TIPO)[keyof typeof USER_TIPO];

export const USER_TIPO_VALUES = Object.values(USER_TIPO) as [UserTipo, ...UserTipo[]];
