import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

let transporte: Transporter | undefined;

function obterTransporte(): Transporter | undefined {
  if (!process.env.SMTP_HOST) return undefined;
  transporte ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporte;
}

/**
 * Envio em melhor esforço (RN-27): sem SMTP configurado, apenas ignora;
 * falhas são registradas e nunca propagadas. Retorna se o e-mail foi aceito.
 */
export async function enviarEmail(email: Email): Promise<boolean> {
  const smtp = obterTransporte();
  if (!smtp) return false;
  try {
    await smtp.sendMail({
      from: process.env.EMAIL_FROM ?? 'Oportuna <nao-responder@oportuna.local>',
      to: email.para,
      subject: email.assunto,
      text: email.texto,
    });
    return true;
  } catch (erro) {
    console.error(`Falha ao enviar e-mail para ${email.para}:`, erro instanceof Error ? erro.message : erro);
    return false;
  }
}
