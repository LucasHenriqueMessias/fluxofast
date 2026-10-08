export type UserRole = 'CLIENTE' | 'CONSULTOR' | 'GESTOR';

export type FlowType = 'ENTRADA' | 'SAIDA' | 'TRANSFERENCIA';

export type TitleStatus = 'PENDENTE' | 'VENCIDO' | 'PAGO_PARCIAL' | 'PAGO' | 'CANCELADO';

export type ReceivableStatus = 'PENDENTE' | 'VENCIDO' | 'RECEBIDO_PARCIAL' | 'RECEBIDO' | 'CANCELADO';

export type CostClassification = 'F' | 'V' | 'CMV' | 'REC' | 'DED' | 'RNO' | 'INV';

export type CashOrigin = 'MANUAL' | 'CONTAS_PAGAR' | 'CONTAS_RECEBER' | 'EXTRATO_OFX' | 'TRANSFERENCIA';

export interface TenantContext {
  id: string;
  companyName: string;
  userRole: UserRole;
  isReadOnly: boolean;
}

export interface TitleFilterParams {
  startDate?: string;
  endDate?: string;
  month?: number;
  year?: number;
  searchSupplier?: string;
  searchCustomer?: string;
  status?: string;
  bankAccountId?: string;
  chartOfAccountId?: string;
  minAmount?: number;
  maxAmount?: number;
}
