import { Resend } from 'resend';

// Folosește VITE_RESEND_API_KEY pentru compatibilitate Vite
const resend = new Resend('re_RtVaPW2G_2HcMqKDW1cJDPweMVVKpcZe5');

async function sendTestEmail() {
  try {
    const result = await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: 'enciumihai123@gmail.com',
      subject: 'Hello World',
      html: '<p>Congrats on sending your <strong>first email</strong>!</p>'
    });
    
    console.log('✅ Email sent successfully:', result);
    return result;
  } catch (error) {
    console.error('❌ Email failed:', error);
    return error;
  }
}

sendTestEmail();
