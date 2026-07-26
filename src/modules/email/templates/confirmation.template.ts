export function confirmationEmailTemplate(fullName: string): string {
  const confirmationUrl = `${process.env.CLIENT_URL ?? "http://localhost:3001"}/confirm-email`

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Confirm your email — OpusLab</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f4f4f7; font-family: Arial, sans-serif; }
    .wrapper { width: 100%; background-color: #f4f4f7; padding: 40px 0; }
    .container { max-width: 560px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header { background-color: #1a1a2e; padding: 32px 40px; text-align: center; }
    .header h1 { margin: 0; color: #ffffff; font-size: 26px; letter-spacing: 1px; }
    .header span { color: #7c6af7; }
    .body { padding: 40px; }
    .body h2 { color: #1a1a2e; font-size: 20px; margin-top: 0; }
    .body p { color: #555770; font-size: 15px; line-height: 1.7; }
    .cta { display: inline-block; margin-top: 24px; padding: 14px 32px; background-color: #7c6af7; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 15px; font-weight: bold; }
    .notice { margin-top: 24px; padding: 16px; background-color: #f4f4f7; border-radius: 6px; }
    .notice p { font-size: 13px; color: #888899; margin: 0; }
    .footer { background-color: #f4f4f7; padding: 24px 40px; text-align: center; }
    .footer p { color: #aaaaaa; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1>Opus<span>Lab</span></h1>
      </div>
      <div class="body">
        <h2>Confirm your email address, ${fullName}</h2>
        <p>
          Thank you for signing up. Please confirm your email address by clicking
          the button below. This link is valid for <strong>24 hours</strong>.
        </p>
        <a class="cta" href="${confirmationUrl}">
          Confirm my email
        </a>
        <div class="notice">
          <p>If you didn't create an OpusLab account, you can safely ignore this email.</p>
        </div>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} OpusLab · This is an automated security email, please do not reply.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `.trim()
}
