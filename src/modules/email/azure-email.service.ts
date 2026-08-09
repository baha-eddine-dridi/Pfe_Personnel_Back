import { EmailClient } from "@azure/communication-email"
import { Injectable } from "@nestjs/common"

import { bankTransferApprovedTemplate } from "./templates/bank-transfer-approved.template"
import { bankTransferRejectedTemplate } from "./templates/bank-transfer-rejected.template"
import { confirmationEmailTemplate } from "./templates/confirmation.template"
import { subscriptionActivatedTemplate } from "./templates/subscription-activated.template"
import { voucherApprovedTemplate } from "./templates/voucher-approved.template"
import { voucherRejectedTemplate } from "./templates/voucher-rejected.template"
import { welcomeEmailTemplate } from "./templates/welcome.template"

type BankTransferEmailPayload = {
  courseTitle: string
  email: string
  fullName: string
}

type EnrollmentApprovedPayload = {
  cohortId: string
  email: string
  enrollmentId: string
  fullName: string
}

type FollowUpSessionReminderPayload = {
  email: string
  fullName: string
  meetingLink?: string
  scheduledAt: string
  sessionTitle: string
}

type InvitationEmailPayload = {
  email: string
  invitationId: string
  role: string
}

type NewUserEmailPayload = {
  email: string
  fullName: string
}

type PaymentEmailPayload = {
  email: string
  fullName: string
  paymentId: string
  subscriptionId: string
}

type SubscriptionActivatedPayload = {
  cohortId: string
  courseTitle?: string
  email: string
  fullName: string
  subscriptionId: string
}

type VoucherApprovedPayload = {
  courseTitle: string
  email: string
  fullName: string
  voucherCode: string
}

type VoucherCodePayload = {
  email: string
  fullName: string
  voucherCode: string
  voucherId: string
}

type VoucherRejectedPayload = {
  courseTitle: string
  email: string
  fullName: string
}

type CertificationReviewRequestedPayload = {
  courseTitle: string
  email: string
  fullName: string
  studentEmail: string
  studentName: string
}

type CertificateApprovedPayload = {
  certificateNumber: string
  courseTitle: string
  email: string
  fullName: string
}

const SENDER_DISPLAY_NAME = "OpusLab"

@Injectable()
export class AzureEmailService {
  private readonly client: EmailClient
  private readonly sender: string

  constructor() {
    const connectionString = process.env.AZURE_COMMUNICATION_CONNECTION_STRING
    const sender = process.env.AZURE_EMAIL_SENDER

    this.client = new EmailClient(connectionString as string)
    this.sender = sender as string
  }

  async sendBankTransferApprovedEmail(
    payload: BankTransferEmailPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: bankTransferApprovedTemplate(
          payload.fullName,
          payload.courseTitle,
        ),
        plainText: `Bonjour ${payload.fullName}, votre justificatif de virement pour le cours "${payload.courseTitle}" a été accepté. Votre inscription sera activée prochainement.`,
        subject: "Virement accepté — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendBankTransferRejectedEmail(
    payload: BankTransferEmailPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: bankTransferRejectedTemplate(
          payload.fullName,
          payload.courseTitle,
        ),
        plainText: `Bonjour ${payload.fullName}, votre justificatif de virement pour le cours "${payload.courseTitle}" a été refusé. Veuillez contacter le support pour plus d'informations.`,
        subject: "Virement refusé — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendConfirmationEmail(payload: NewUserEmailPayload): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: confirmationEmailTemplate(payload.fullName),
        plainText: `Hello ${payload.fullName}, please confirm your email address by visiting your dashboard.`,
        subject: "Confirm your email — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendEnrollmentApprovedEmail(
    payload: EnrollmentApprovedPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        plainText: `Hello ${payload.fullName}, your enrollment (${payload.enrollmentId}) in cohort ${payload.cohortId} has been approved. Welcome aboard!`,
        subject: "Enrollment confirmed — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendFollowUpSessionReminderEmail(
    payload: FollowUpSessionReminderPayload,
  ): Promise<void> {
    const dateFormatted = new Date(payload.scheduledAt).toLocaleString(
      "fr-FR",
      {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Africa/Algiers",
      },
    )

    const poller = await this.client.beginSend({
      content: {
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Rappel de session de suivi</h2>
            <p>Bonjour <strong>${payload.fullName}</strong>,</p>
            <p>Vous avez une session de suivi prévue prochainement :</p>
            <ul>
              <li><strong>Session :</strong> ${payload.sessionTitle}</li>
              <li><strong>Date :</strong> ${dateFormatted}</li>
              ${payload.meetingLink ? `<li><strong>Lien de la réunion :</strong> <a href="${payload.meetingLink}">${payload.meetingLink}</a></li>` : ""}
            </ul>
            ${payload.meetingLink ? `<p><a href="${payload.meetingLink}" style="display:inline-block;padding:12px 24px;background:#1a73e8;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;">Rejoindre la réunion</a></p>` : ""}
            <p>N'oubliez pas de vous y connecter à l'heure prévue.</p>
            <p style="color: #666; font-size: 13px;">— L'équipe OpusLab</p>
          </div>
        `,
        plainText: `Rappel : Vous avez une session de suivi "${payload.sessionTitle}" prévue le ${dateFormatted}.${payload.meetingLink ? ` Lien : ${payload.meetingLink}` : ""} — L'équipe OpusLab`,
        subject: `Rappel : Session de suivi "${payload.sessionTitle}"`,
      },
      recipients: {
        to: [{ address: payload.email }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendInvitationEmail(payload: InvitationEmailPayload): Promise<void> {
    const allUrls = (process.env.CLIENT_URL ?? "")
      .split(",")
      .map((u) => u.trim())
      .filter(Boolean)
    const fallback = allUrls[0] ?? "http://localhost:3000"

    const getPortalUrl = (role: string): string => {
      const find = (prefix: string) =>
        allUrls.find((u) => {
          try {
            return new URL(u).hostname.startsWith(prefix)
          } catch {
            return false
          }
        })
      if (role === "instructor") return find("instructor.") ?? fallback
      if (role === "admin") return find("admin.") ?? fallback
      return find("app.") ?? fallback
    }

    const acceptLink = `${getPortalUrl(payload.role)}/login?invitationId=${payload.invitationId}`
    const roleLabels: Record<string, string> = {
      admin: "Administrateur",
      instructor: "Instructeur",
      student: "Étudiant",
    }
    const roleLabel = roleLabels[payload.role] ?? payload.role

    const poller = await this.client.beginSend({
      content: {
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Invitation à rejoindre OpusLab</h2>
            <p>Vous avez été invité en tant que <strong>${roleLabel}</strong> sur la plateforme OpusLab.</p>
            <p>Cliquez sur le lien ci-dessous pour accepter votre invitation et créer votre compte :</p>
            <p style="margin: 24px 0;">
              <a href="${acceptLink}" style="background: #22D3EE; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Accepter l'invitation
              </a>
            </p>
            <p style="color: #666; font-size: 13px;">Si vous ne vous attendiez pas à cette invitation, ignorez cet email.</p>
          </div>
        `,
        plainText: `Vous avez été invité en tant que ${roleLabel} sur OpusLab. Acceptez votre invitation ici : ${acceptLink}`,
        subject: "Vous êtes invité sur OpusLab 🎓",
      },
      recipients: {
        to: [{ address: payload.email }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendPaymentApprovedEmail(payload: PaymentEmailPayload): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        plainText: `Hello ${payload.fullName}, your payment (${payload.paymentId}) for subscription ${payload.subscriptionId} has been approved.`,
        subject: "Payment confirmed — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendPaymentRejectedEmail(payload: PaymentEmailPayload): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        plainText: `Hello ${payload.fullName}, your payment (${payload.paymentId}) for subscription ${payload.subscriptionId} was declined. Please try again or contact support.`,
        subject: "Payment declined — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendSubscriptionActivatedEmail(
    payload: SubscriptionActivatedPayload,
  ): Promise<void> {
    const courseTitle = payload.courseTitle ?? "votre cours"
    const poller = await this.client.beginSend({
      content: {
        html: subscriptionActivatedTemplate(payload.fullName, courseTitle),
        plainText: `Bonjour ${payload.fullName}, votre inscription au cours "${courseTitle}" est maintenant active ! Rendez-vous sur votre tableau de bord pour commencer.`,
        subject: "Inscription activée 🎉 — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendSubscriptionActivatedEmailWithTemplate(
    payload: BankTransferEmailPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: subscriptionActivatedTemplate(
          payload.fullName,
          payload.courseTitle,
        ),
        plainText: `Bonjour ${payload.fullName}, votre inscription au cours "${payload.courseTitle}" est maintenant active ! Rendez-vous sur votre tableau de bord pour commencer.`,
        subject: "Inscription activée 🎉 — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendVoucherApprovedEmail(
    payload: VoucherApprovedPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: voucherApprovedTemplate(
          payload.fullName,
          payload.courseTitle,
          payload.voucherCode,
        ),
        plainText: `Bonjour ${payload.fullName}, votre demande de voucher pour le cours "${payload.courseTitle}" a été approuvée ! Votre code voucher : ${payload.voucherCode}. Utilisez-le lors de votre inscription pour activer votre accès.`,
        subject: "Voucher approuvé — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendVoucherCodeEmail(payload: VoucherCodePayload): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        plainText: `Hello ${payload.fullName}, here is your voucher code: ${payload.voucherCode}. Use it at checkout to apply your discount.`,
        subject: "Your voucher code — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendVoucherRejectedEmail(
    payload: VoucherRejectedPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: voucherRejectedTemplate(payload.fullName, payload.courseTitle),
        plainText: `Bonjour ${payload.fullName}, votre demande de voucher pour le cours "${payload.courseTitle}" a été refusée. Veuillez contacter le support pour plus d'informations.`,
        subject: "Demande de voucher refusée — OpusLab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendCertificateApprovedEmail(
    payload: CertificateApprovedPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #0f172a;">
            <h2 style="color:#0ea5e9;">Votre certificat Opus Lab est disponible</h2>
            <p>Bonjour <strong>${payload.fullName}</strong>,</p>
            <p>Votre certification pour le cours <strong>${payload.courseTitle}</strong> a ete validee par votre instructor.</p>
            <p>Numero du certificat : <strong>${payload.certificateNumber}</strong></p>
            <p>Vous pouvez le telecharger depuis votre profil etudiant, section <strong>Mes certificats</strong>.</p>
            <p style="color:#64748b;font-size:13px;">Opus Lab</p>
          </div>
        `,
        plainText: `Bonjour ${payload.fullName}, votre certification pour le cours "${payload.courseTitle}" a ete validee. Numero: ${payload.certificateNumber}.`,
        subject: "Certificat valide - Opus Lab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }

  async sendCertificationReviewRequestedEmail(
    payload: CertificationReviewRequestedPayload,
  ): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #0f172a;">
            <h2 style="color:#0ea5e9;">Validation certification demandee</h2>
            <p>Bonjour <strong>${payload.fullName}</strong>,</p>
            <p>L'etudiant <strong>${payload.studentName}</strong> a termine les conditions du cours <strong>${payload.courseTitle}</strong> et demande une validation de certification.</p>
            <ul>
              <li>Etudiant : ${payload.studentName}</li>
              <li>Email : ${payload.studentEmail}</li>
              <li>Cours : ${payload.courseTitle}</li>
            </ul>
            <p>Merci de verifier son suivi dans votre dashboard instructor, puis d'approuver ou refuser la certification.</p>
            <p style="color:#64748b;font-size:13px;">Opus Lab</p>
          </div>
        `,
        plainText: `${payload.studentName} demande une validation certification pour le cours "${payload.courseTitle}". Verifiez son profil dans le dashboard instructor.`,
        subject: "Validation certification demandee - Opus Lab",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }
  async sendWelcomeEmail(payload: NewUserEmailPayload): Promise<void> {
    const poller = await this.client.beginSend({
      content: {
        html: welcomeEmailTemplate(payload.fullName),
        plainText: `Welcome ${payload.fullName}! We're thrilled to have you on board at OpusLab.`,
        subject: "Welcome to OpusLab 🎉",
      },
      recipients: {
        to: [{ address: payload.email, displayName: payload.fullName }],
      },
      replyTo: [{ address: this.sender, displayName: SENDER_DISPLAY_NAME }],
      senderAddress: this.sender,
    })
    await poller.pollUntilDone()
  }
}

