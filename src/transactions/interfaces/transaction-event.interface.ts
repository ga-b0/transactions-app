import { TransactionStatus } from '../enums/transaction-status.enum'

export interface TransactionEvent {
  actor: string | null
  id: string
  message: string
  status: TransactionStatus
  timestamp: string | null
  transaction_id: string
}
