import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  orderId?: string
  downloads?: Array<{ name: string; url: string }>
}

const colors = { paper: '#ffffff', ink: '#34213a', accent: '#a52e40', muted: '#756c79' }

function PurchaseConfirmation({ orderId = '', downloads = [] }: Props) {
  return <Html lang="pt-BR" dir="ltr"><Head /><Preview>Pagamento confirmado! Seus materiais da Lírio Doce estão disponíveis.</Preview>
    <Body style={{ backgroundColor: colors.paper, fontFamily: 'Arial, sans-serif', color: colors.ink }}>
      <Container style={{ maxWidth: '560px', padding: '32px 24px' }}>
        <Heading style={{ color: colors.accent }}>Lírio Doce</Heading>
        <Heading as="h2">Sua compra foi confirmada!</Heading>
        <Text>Obrigada pela sua compra. Seus materiais digitais estão prontos para baixar.</Text>
        {orderId && <Text style={{ color: colors.muted }}>Pedido: {orderId}</Text>}
        {downloads.map((file, index) => <Section key={`${file.name}-${index}`} style={{ marginBottom: '20px' }}>
          <Text><strong>{file.name}</strong></Text>
          <Button href={file.url} style={{ backgroundColor: colors.accent, color: colors.paper, padding: '14px 22px', borderRadius: '6px' }}>Baixar arquivo ZIP / PDF</Button>
        </Section>)}
        <Text>Os links acima são pessoais e válidos por 7 dias. Salve os arquivos no seu aparelho e não compartilhe esta mensagem. Depois desse prazo, peça um novo link ao suporte ou acesse seus downloads em <Link href="https://christmas-message-box.lovable.app/minha-conta">Minha Conta</Link> usando o mesmo e-mail da compra.</Text>
        <Hr />
        <Heading as="h2">Como descompactar o ZIP</Heading>
        <Text><strong>Android:</strong> abra o aplicativo Arquivos (ou Files do Google), encontre o ZIP em Downloads, toque nele e escolha Extrair. Os PDFs ficam na pasta extraída.</Text>
        <Text><strong>iPhone ou iPad:</strong> salve o ZIP no aplicativo Arquivos e toque nele. Uma pasta com os PDFs será criada automaticamente.</Text>
        <Text><strong>Windows:</strong> clique com o botão direito no ZIP, escolha Extrair tudo e confirme. <strong>Mac:</strong> dê dois cliques no ZIP para criar a pasta.</Text>
        <Text>Depois, abra os PDFs para visualizar e imprimir. Se o download estiver incompleto, baixe novamente antes de extrair.</Text>
        <Hr />
        <Heading as="h2">Precisa de ajuda?</Heading>
        <Text>WhatsApp: <Link href="https://wa.me/5545988018222">(45) 98801-8222</Link><br />E-mail: <Link href="mailto:papelarialiriodoce@gmail.com">papelarialiriodoce@gmail.com</Link></Text>
        <Text>Você também pode responder a esta mensagem. Informe o número do pedido para facilitar o atendimento.</Text>
      </Container>
    </Body>
  </Html>
}

export const template = {
  component: PurchaseConfirmation,
  subject: 'Compra confirmada — seus materiais da Lírio Doce',
  displayName: 'Confirmação de compra e download',
  previewData: { orderId: 'Pedido de exemplo', downloads: [{ name: 'Super Pacote Educativo — 10 materiais', url: 'https://christmas-message-box.lovable.app/minha-conta' }] },
} satisfies TemplateEntry