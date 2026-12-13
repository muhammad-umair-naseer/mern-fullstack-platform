import { sendMail, escapeHtml } from '../../services/mailTransport.js';
export { smtpReady } from '../../services/mailTransport.js';
export const CODE_TTL_MIN = 2;
export const sendVerificationCode = ({ name, email, code, purpose }) => {
  const reset = purpose === 'password-reset';
  const label = reset ? 'password reset' : 'verification';
  const note = `It expires in ${CODE_TTL_MIN} minutes. If you did not request this, ignore this email.`;
  return sendMail({
    from: { name: 'Cortexis', address: 'no-reply@cortexissolutionhub.com' },
    to: email, subject: reset ? 'Reset your Cortexis password' : 'Verify your Cortexis email',
    text: `Hello ${name}, your ${label} code is ${code}. ${note}`,
    html: `<p>Hello ${escapeHtml(name)},</p><p>Your ${label} code is <strong>${escapeHtml(code)}</strong>.</p><p>${note}</p>`,
  });
};
