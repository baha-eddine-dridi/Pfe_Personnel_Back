export function subscriptionActivatedTemplate(
  fullName: string,
  courseTitle: string,
): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Inscription activée — OpusLab</title>
</head>
<body style="margin:0;padding:0;background-color:#000727;font-family:'Montserrat',Arial,sans-serif;">
  <div style="width:100%;background-color:#000727;padding:40px 0;">
    <div style="max-width:560px;margin:0 auto;background-color:#101841;border-radius:16px;overflow:hidden;border:1px solid rgba(229,231,235,0.1);">
      <!-- Header -->
      <div style="background-color:#000727;padding:32px 40px;text-align:center;border-bottom:1px solid rgba(229,231,235,0.1);">
        <h1 style="margin:0;color:#FFFFFF;font-size:26px;letter-spacing:1px;font-family:'Montserrat',Arial,sans-serif;">
          Opus<span style="color:#D84FFF;">Lab</span>
        </h1>
      </div>
      <!-- Body -->
      <div style="padding:40px;">
        <h2 style="color:#FFFFFF;font-size:20px;margin-top:0;font-family:'Montserrat',Arial,sans-serif;">
          🎉 Inscription activée !
        </h2>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Bonjour <strong style="color:#FFFFFF;">${fullName}</strong>,
        </p>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Votre inscription au cours
          <strong style="color:#00DEFC;">${courseTitle}</strong>
          est maintenant active. Vous pouvez commencer votre apprentissage dès maintenant !
        </p>
        <!-- Info Box -->
        <div style="margin:24px 0;padding:20px;background-color:#000727;border-radius:16px;border:1px solid rgba(216,79,255,0.3);">
          <p style="color:#8E98A8;font-size:14px;line-height:1.7;margin:0;">
            Accédez à votre tableau de bord pour retrouver vos cours, suivre votre progression et interagir avec la communauté.
          </p>
        </div>
        <!-- CTA Button -->
        <div style="text-align:center;margin-top:32px;">
          <a href="https://app.opuslab-edtech.com/dashboard" style="display:inline-block;padding:12px 32px;background-color:#D84FFF;color:#FFFFFF;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:700;font-family:'Roboto',Arial,sans-serif;box-shadow:0 0 15px rgba(216,79,255,0.4);">
            Commencer le cours
          </a>
        </div>
      </div>
      <!-- Footer -->
      <div style="padding:24px 40px;text-align:center;border-top:1px solid rgba(229,231,235,0.1);">
        <p style="color:#8E98A8;font-size:12px;margin:0;font-family:'Roboto',Arial,sans-serif;">
          © ${new Date().getFullYear()} OpusLab — Tous droits réservés
        </p>
      </div>
    </div>
  </div>
</body>
</html>`
}
