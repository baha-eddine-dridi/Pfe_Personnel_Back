export function welcomeEmailTemplate(fullName: string): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Bienvenue sur OpusLab</title>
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
          Bienvenue, ${fullName} ! 🎉
        </h2>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Nous sommes ravis de vous accueillir sur <strong style="color:#FFFFFF;">OpusLab</strong>.
          Votre espace d'apprentissage est prêt.
        </p>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Explorez nos cours, suivez votre progression et connectez-vous avec une communauté de passionnés.
        </p>
        <!-- CTA Button -->
        <div style="text-align:center;margin-top:32px;">
          <a href="https://app.opuslab-edtech.com/dashboard" style="display:inline-block;padding:12px 32px;background-color:#D84FFF;color:#FFFFFF;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:700;font-family:'Roboto',Arial,sans-serif;box-shadow:0 0 15px rgba(216,79,255,0.4);">
            Accéder à mon espace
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
