export function voucherApprovedTemplate(
  fullName: string,
  courseTitle: string,
  voucherCode: string,
): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Voucher Approuvé — OpusLab</title>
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
          Votre demande a été approuvée ! 🎉
        </h2>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Bonjour <strong style="color:#FFFFFF;">${fullName}</strong>,
        </p>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Votre demande de voucher pour le cours
          <strong style="color:#00DEFC;">${courseTitle}</strong>
          a été approuvée par notre équipe.
        </p>
        <!-- Voucher Code Box -->
        <div style="margin:24px 0;padding:24px;background-color:#000727;border-radius:16px;text-align:center;border:1px solid rgba(216,79,255,0.3);">
          <p style="color:#8E98A8;font-size:12px;margin:0 0 8px 0;text-transform:uppercase;letter-spacing:1px;font-family:'Roboto',Arial,sans-serif;">
            Votre code voucher
          </p>
          <p style="color:#D84FFF;font-size:28px;font-weight:700;margin:0;letter-spacing:3px;font-family:'Montserrat',monospace;">
            ${voucherCode}
          </p>
        </div>
        <p style="color:#8E98A8;font-size:14px;line-height:1.7;">
          Utilisez ce code lors de votre inscription pour activer votre accès au cours.
        </p>
        <!-- CTA Button -->
        <div style="text-align:center;margin-top:32px;">
          <a href="https://app.opuslab-edtech.com" style="display:inline-block;padding:12px 32px;background-color:#D84FFF;color:#FFFFFF;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:700;font-family:'Roboto',Arial,sans-serif;box-shadow:0 0 15px rgba(216,79,255,0.4);">
            Accéder à la plateforme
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
