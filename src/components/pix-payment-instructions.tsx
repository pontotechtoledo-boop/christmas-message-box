import { whatsappPurchaseLink } from "@/lib/pix-reminder";

export function PixPaymentInstructions({ productName }: { productName?: string | undefined }) {
  return <section aria-label="Como comprar" className="mb-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-5 text-foreground">
    <p>Pague com <strong>Pix, cartão ou boleto</strong>.</p>
    <p><strong>1.</strong> Digite seu e-mail para receber o produto e clique em <strong>Continuar</strong>.</p>
    <p><strong>2.</strong> Após o pagamento, o produto estará liberado no seu e-mail e aqui no site.</p>
    <p className="text-muted-foreground">Em caso de dúvidas, <a href={whatsappPurchaseLink(productName)} target="_blank" rel="noreferrer" className="font-semibold text-green-700 underline">realize sua compra diretamente pelo WhatsApp</a>.</p>
  </section>;
}
