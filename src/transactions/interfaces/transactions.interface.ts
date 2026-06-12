import { SourceSystem } from '../enums/source-system.enum'
import { TransactionStatus } from '../enums/transaction-status.enum'
import { TransactionType } from '../enums/transaction-type.enum'
import { Json } from '../types/json.type'

export interface Transaction {
  created_at: string | null
  error_message: string | null
  external_id: string | null
  id: string
  last_updated: string | null
  payload: Json | null
  received_at: string | null
  source_system: SourceSystem
  status: TransactionStatus
  type: TransactionType
}
