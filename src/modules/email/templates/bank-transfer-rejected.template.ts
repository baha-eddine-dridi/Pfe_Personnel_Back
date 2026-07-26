export function bankTransferRejectedTemplate(
  fullName: string,
  courseTitle: string,
): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Virement bancaire refusé — OpusLab</title>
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
          Justificatif de virement refusé
        </h2>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Bonjour <strong style="color:#FFFFFF;">${fullName}</strong>,
        </p>
        <p style="color:#8E98A8;font-size:15px;line-height:1.7;">
          Nous vous informons que votre justificatif de virement bancaire pour le cours
          <strong style="color:#00DEFC;">${courseTitle}</strong>
          a été refusé par l'administration.
        </p>
        <!-- Info Box -->
        <div style="margin:24px 0;padding:20px;background-color:#000727;border-radius:16px;border:1px solid rgba(220,38,38,0.3);">
          <p style="color:#8E98A8;font-size:14px;line-height:1.7;margin:0;">
            Cela peut être dû à un document illisible, un montant incorrect ou un virement non identifié.
            Vous pouvez soumettre un nouveau justificatif ou contacter notre support pour obtenir des précisions.
          </p>
        </div>
        <!-- CTA Button -->
        <div style="text-align:center;margin-top:32px;">
          <a href="mailto:support@opuslab.tn" style="display:inline-block;padding:12px 32px;background-color:transparent;color:#D84FFF;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:700;font-family:'Roboto',Arial,sans-serif;border:1px solid #D84FFF;">
            Contacter le support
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
