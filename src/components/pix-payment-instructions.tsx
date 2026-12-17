import { whatsappPurchaseLink } from "@/lib/pix-reminder";

export function PixPaymentInstructions({ productName }: { productName?: string | undefined }) {
  return <section aria-label="Como pagar com Pix" className="mb-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-5 text-foreground">
    <p>Pague com <strong>Pix, cartão ou boleto</strong>.</p>
    <p><strong>Como pagar com Pix:</strong> 1. Digite seu e-mail, escolha <strong>Pix</strong> e continue. 2. Copie o código Pix (ou escaneie o QR Code) e pague no app do seu banco.</p>
    <p className="text-muted-foreground">Download liberado na hora, aqui e no seu e-mail.</p>
    <p className="text-muted-foreground">Em caso de dúvidas, <a href={whatsappPurchaseLink(productName)} target="_blank" rel="noreferrer" className="font-semibold text-green-700 underline">realize sua compra diretamente pelo WhatsApp</a>.</p>
  </section>;
}
