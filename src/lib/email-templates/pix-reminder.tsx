import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { whatsappPurchaseLink } from '../pix-reminder'

interface Props {
  products?: string[]
  total?: string
  checkoutUrl?: string
}

const colors = { paper: '#ffffff', ink: '#34213a', accent: '#a52e40', muted: '#756c79', whatsapp: '#1f8f4e' }

function PixReminder({ products = [], total = '', checkoutUrl = 'https://liriodoce.lovable.app/produtos' }: Props) {
  return <Html lang="pt-BR" dir="ltr"><Head /><Preview>Seu pedido na Lírio Doce está aguardando o pagamento por Pix.</Preview>
    <Body style={{ backgroundColor: colors.paper, fontFamily: 'Arial, sans-serif', color: colors.ink }}>
      <Container style={{ maxWidth: '560px', padding: '32px 24px' }}>
        <Heading style={{ color: colors.accent }}>Lírio Doce</Heading>
        <Heading as="h2">Seu pedido está aguardando o pagamento</Heading>
        <Text>Olá! Você iniciou uma compra na Lírio Doce, mas o pagamento por Pix ainda não foi concluído.</Text>
        {products.length > 0 && <Section>
          {products.map((name, index) => <Text key={`${name}-${index}`} style={{ margin: '4px 0' }}><strong>{name}</strong></Text>)}
          {total && <Text style={{ color: colors.muted }}>Total do pedido: {total}</Text>}
        </Section>}
        <Text>Para concluir, toque no botão abaixo, gere um novo código Pix e pague no app do seu banco. O download é liberado na hora.</Text>
        <Button href={checkoutUrl} style={{ backgroundColor: colors.accent, color: colors.paper, padding: '14px 22px', borderRadius: '6px' }}>Concluir meu pedido</Button>
        <Hr style={{ margin: '28px 0' }} />
        <Heading as="h2">Prefere comprar pelo WhatsApp?</Heading>
        <Text>Se preferir, faça sua compra diretamente com a gente pelo WhatsApp. Também tiramos qualquer dúvida por lá.</Text>
        <Button href={whatsappPurchaseLink(products[0])} style={{ backgroundColor: colors.whatsapp, color: colors.paper, padding: '14px 22px', borderRadius: '6px' }}>Comprar pelo WhatsApp</Button>
        <Text style={{ color: colors.muted }}>WhatsApp: <Link href="https://wa.me/5545988018222">(45) 98801-8222</Link></Text>
        <Hr style={{ margin: '28px 0' }} />
        <Text style={{ color: colors.muted }}>Se você já fez o pagamento, pode desconsiderar esta mensagem. Este é o único lembrete deste pedido.</Text>
      </Container>
    </Body>
  </Html>
}

export const template = {
  component: PixReminder,
  subject: 'Seu pedido na Lírio Doce está aguardando o pagamento',
  displayName: 'Lembrete de Pix não pago',
  previewData: { products: ['Kit Maternal Completo — 7 kits de atividades'], total: 'R$ 8,90', checkoutUrl: 'https://liriodoce.lovable.app/produtos' },
} satisfies TemplateEntry
