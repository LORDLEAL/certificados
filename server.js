require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// Permite requisições do seu GitHub Pages ou teste local
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', servico: 'API de Certificados - Mamãe' });
});

app.post('/enviar-certificado', async (req, res) => {
  try {
    const {
      to_email,
      to_name,
      curso,
      carga_horaria,
      periodo,
      nome_arquivo,
      pdf_base64
    } = req.body;

    if (!to_email || !pdf_base64) {
      return res.status(400).json({ erro: 'Destinatário ou PDF ausente.' });
    }

    // Remove o prefixo "data:application/pdf;filename=...;base64," se existir
    const base64Limpo = pdf_base64.includes('base64,')
      ? pdf_base64.split('base64,')[1]
      : pdf_base64;

    const assunto = `Certificado de Conclusão - ${curso || 'Curso Profissionalizante'}`;
    const corpoTexto = [
      `Olá, ${to_name || 'aluno(a)'}!`,
      '',
      `Segue em anexo o seu certificado referente ao curso "${curso || ''}"` +
      (carga_horaria ? `, carga horária de ${carga_horaria} horas` : '') +
      (periodo ? `, período ${periodo}` : '') + '.',
      '',
      'CCInter Clube da Turma Santa Terezinha.',
      'Esta é uma mensagem automática; não responda a este e-mail. Em caso de dúvida, procure diretamente a secretaria.'
    ].join('\n');

    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: to_email,
      subject: assunto,
      text: corpoTexto,
      attachments: [
        {
          filename: nome_arquivo || 'Certificado.pdf',
          content: Buffer.from(base64Limpo, 'base64'),
          contentType: 'application/pdf'
        }
      ]
    });

    return res.json({ enviado: true });
  } catch (err) {
    console.error('Erro ao enviar e-mail:', err);
    return res.status(500).json({ erro: 'Falha no envio SMTP.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
