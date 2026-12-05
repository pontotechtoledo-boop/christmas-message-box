import { sendTemplateEmail } from './email-templates/send-email'

// Called only after Stripe signature verification; never accepts browser recipients.
export async function sendPurchaseConfirmation(orderId: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data: order, error } = await supabaseAdmin.from('orders').select('id,email,status').eq('id', orderId).maybeSingle()
  if (error) throw new Error(error.message)
  if (!order || order.status !== 'paid') return
  const { data: items, error: itemError } = await supabaseAdmin.from('order_items').select('product_id,product_name').eq('order_id', order.id)
  if (itemError) throw new Error(itemError.message)
  if (!items?.length) throw new Error('Pedido sem materiais para entrega')
  const downloads: Array<{ name: string; url: string }> = []
  for (const item of items) {
    if (!item.product_id) throw new Error('Produto do pedido indisponível')
    const { data: product, error: productError } = await supabaseAdmin.from('products').select('file_path').eq('id', item.product_id).maybeSingle()
    if (productError || !product?.file_path) throw new Error('Arquivo do pedido indisponível')
    const { data: signed, error: signError } = await supabaseAdmin.storage.from('product-files').createSignedUrl(product.file_path, 7 * 24 * 60 * 60, { download: true })
    if (signError || !signed) throw new Error('Não foi possível gerar o download')
    downloads.push({ name: item.product_name, url: signed.signedUrl })
  }
  return sendTemplateEmail('purchase-confirmation', order.email, {
    templateData: { orderId: order.id, downloads },
    replyTo: 'papelarialiriodoce@gmail.com',
    idempotencyKey: `purchase-confirmation-${order.id}`,
  })
}