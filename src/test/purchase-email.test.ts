import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ send: vi.fn(), order: { id: 'order-1', email: 'buyer@example.com', status: 'paid' }, sign: vi.fn(), queries: vi.fn() }))
vi.mock('@/lib/email-templates/send-email', () => ({ sendTemplateEmail: mocks.send }))
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: (table: string) => {
    const result = table === 'orders' ? { data: mocks.order, error: null } : table === 'order_items' ? { data: [{ product_id: 'kit-1', product_name: 'Kit educativo' }], error: null } : { data: { file_path: 'kit.zip' }, error: null }
    const query = { select: () => query, eq: () => query, maybeSingle: async () => result, then: (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve) }
    return query
  },
  storage: { from: () => ({ createSignedUrl: mocks.sign }) },
} }))

import { sendPurchaseConfirmation } from '@/lib/purchase-email.server'

describe('Paid purchase email delivery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.order.status = 'paid'
    mocks.sign.mockResolvedValue({ data: { signedUrl: 'https://download.example/kit' }, error: null })
    mocks.send.mockResolvedValue({ sent: true })
  })
  it('delivers the purchased ZIP link to the order email with support reply-to', async () => {
    await sendPurchaseConfirmation('order-1')
    expect(mocks.send).toHaveBeenCalledWith('purchase-confirmation', 'buyer@example.com', {
      templateData: { orderId: 'order-1', downloads: [{ name: 'Kit educativo', url: 'https://download.example/kit' }] },
      replyTo: 'papelarialiriodoce@gmail.com', idempotencyKey: 'purchase-confirmation-order-1',
    })
  })
  it('never delivers unpaid orders', async () => {
    mocks.order.status = 'pending'
    await sendPurchaseConfirmation('order-1')
    expect(mocks.send).not.toHaveBeenCalled()
    expect(mocks.sign).not.toHaveBeenCalled()
  })
  it('deduplicates retries by the purchase rather than the Stripe event', async () => {
    await sendPurchaseConfirmation('order-1')
    await sendPurchaseConfirmation('order-1')
    expect(mocks.send.mock.calls[0]?.[2].idempotencyKey).toBe('purchase-confirmation-order-1')
    expect(mocks.send.mock.calls[1]?.[2].idempotencyKey).toBe('purchase-confirmation-order-1')
  })
  it('does not retry suppressed recipients', async () => {
    mocks.send.mockResolvedValue({ sent: false, reason: 'recipient_suppressed' })
    await expect(sendPurchaseConfirmation('order-1')).resolves.toEqual({ sent: false, reason: 'recipient_suppressed' })
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })
  it('propagates send failures so the signed webhook can be retried', async () => {
    mocks.send.mockRejectedValue(new Error('domain_not_verified'))
    await expect(sendPurchaseConfirmation('order-1')).rejects.toThrow('domain_not_verified')
  })
})