import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
  Section,
  Button,
} from 'npm:@react-email/components@0.0.22'
import * as React from 'npm:react@18.3.1'

interface ReviewReminderEmailProps {
  customerName: string
  organizationName: string
  orderDate: string
  orderAmount: string
  reviewUrl: string
}

export const ReviewReminderEmail = ({
  customerName,
  organizationName,
  orderDate,
  orderAmount,
  reviewUrl,
}: ReviewReminderEmailProps) => (
  <Html>
    <Head />
    <Preview>Partagez votre expérience avec {organizationName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Votre avis nous intéresse !</Heading>
        
        <Text style={text}>
          Bonjour {customerName},
        </Text>
        
        <Text style={text}>
          Nous espérons que vous êtes satisfait de votre commande du {orderDate} 
          chez <strong>{organizationName}</strong> d'un montant de {orderAmount} FCFA.
        </Text>
        
        <Text style={text}>
          Votre avis est précieux pour nous aider à améliorer nos services et 
          pour guider d'autres clients dans leurs choix.
        </Text>
        
        <Section style={buttonContainer}>
          <Button
            href={reviewUrl}
            style={button}
          >
            Laisser un avis
          </Button>
        </Section>
        
        <Text style={text}>
          Cela ne prendra que quelques minutes et nous aiderait énormément !
        </Text>
        
        <Text style={footerText}>
          Merci pour votre confiance,<br />
          L'équipe {organizationName}
        </Text>
        
        <Text style={disclaimer}>
          Si vous avez déjà laissé un avis, vous pouvez ignorer ce message.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default ReviewReminderEmail

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
}

const container = {
  backgroundColor: '#ffffff',
  border: '1px solid #f0f0f0',
  borderRadius: '8px',
  margin: '40px auto',
  padding: '40px',
  width: '600px',
}

const h1 = {
  color: '#333',
  fontSize: '24px',
  fontWeight: 'bold',
  textAlign: 'center' as const,
  margin: '0 0 30px',
}

const text = {
  color: '#555',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '16px 0',
}

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '32px 0',
}

const button = {
  backgroundColor: '#16a34a',
  borderRadius: '6px',
  color: '#ffffff',
  fontSize: '16px',
  fontWeight: 'bold',
  padding: '12px 24px',
  textAlign: 'center' as const,
  textDecoration: 'none',
  display: 'inline-block',
}

const footerText = {
  color: '#666',
  fontSize: '14px',
  lineHeight: '1.6',
  margin: '32px 0 16px',
}

const disclaimer = {
  color: '#999',
  fontSize: '12px',
  fontStyle: 'italic',
  textAlign: 'center' as const,
  margin: '24px 0 0',
}