export function PixPaymentInstructions() {
  return <section aria-label="Como pagar com Pix" className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
    <h2 className="font-bold">Como pagar com Pix</h2>
    <ol className="mt-2 list-decimal space-y-1 pl-5 leading-6">
      <li>Informe seu e-mail e avance até o botão <strong>Continuar</strong> para gerar seu Pix.</li>
      <li>No celular, copie o código Pix e cole na opção <strong>Pix Copia e Cola</strong> do aplicativo do seu banco. Você também pode escanear o QR Code com outro aparelho.</li>
      <li>Confira o valor e confirme o pagamento no seu banco. Depois, volte para esta página.</li>
    </ol>
    <p className="mt-2 text-xs leading-5 text-muted-foreground">Após a confirmação do pagamento, seu download será liberado aqui no site e o link também será enviado ao seu e-mail.</p>
  </section>;
}