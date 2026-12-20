/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ORDERS_SHEET_URL?: string
  /** Стара назва змінної, підтримується для сумісності */
  readonly VITE_ORDER_WEBHOOK_URL?: string
  readonly VITE_BASE_PATH?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
