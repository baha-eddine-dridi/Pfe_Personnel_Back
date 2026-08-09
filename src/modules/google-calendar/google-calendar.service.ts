import { Injectable, Logger } from "@nestjs/common"
import { existsSync, readFileSync } from "fs"
import { google } from "googleapis"

export interface CalendarEventResult {
  eventId: string
  meetingLink: string
}

export interface CreateCalendarEventArgs {
  attendees?: string[]
  end: Date
  start: Date
  summary: string
}

export interface UpdateCalendarEventArgs {
  attendees?: string[]
  end?: Date
  eventId: string
  start?: Date
  summary?: string
}

function readMeetingsPrivateKey(): string {
  const secretPath = "/run/secrets/meetings_private_key"
  if (existsSync(secretPath)) {
    return readFileSync(secretPath, "utf8").trim()
  }
  return (process.env.MEETINGS_PRIVATE_KEY ?? "").replace(/\\n/g, "\n")
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`)
  }
  return value
}

@Injectable()
export class GoogleCalendarService {
  private calendar: ReturnType<typeof google.calendar>
  private readonly logger = new Logger(GoogleCalendarService.name)

  constructor() {
    const authMode =
      process.env.GOOGLE_CALENDAR_AUTH_MODE?.trim().toLowerCase() ??
      "service_account"

    if (authMode === "oauth") {
      const auth = new google.auth.OAuth2(
        requireEnv("GOOGLE_CALENDAR_CLIENT_ID"),
        requireEnv("GOOGLE_CALENDAR_CLIENT_SECRET"),
      )
      auth.setCredentials({
        refresh_token: requireEnv("GOOGLE_CALENDAR_REFRESH_TOKEN"),
      })

      this.calendar = google.calendar({ auth, version: "v3" })
      this.logger.log("Google Calendar initialized with OAuth refresh token")
      return
    }

    const auth = new google.auth.JWT({
      email: requireEnv("MEETINGS_CLIENT_EMAIL"),
      key: readMeetingsPrivateKey(),
      scopes: ["https://www.googleapis.com/auth/calendar"],
      subject: process.env.MEETINGS_SUBJECT,
    })

    this.calendar = google.calendar({ auth, version: "v3" })
    this.logger.log("Google Calendar initialized with service account")
  }

  async createEvent(
    args: CreateCalendarEventArgs,
  ): Promise<CalendarEventResult> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID || "primary"

    const response = await this.calendar.events.insert({
      calendarId,
      conferenceDataVersion: 1,
      requestBody: {
        attendees: this.buildAttendees(args.attendees),
        conferenceData: {
          createRequest: {
            conferenceSolutionKey: { type: "hangoutsMeet" },
            requestId: `followup-${Date.now()}`,
          },
        },
        end: {
          dateTime: args.end.toISOString(),
          timeZone: "Africa/Algiers",
        },
        location: "Online",
        start: {
          dateTime: args.start.toISOString(),
          timeZone: "Africa/Algiers",
        },
        summary: args.summary,
      },
      sendUpdates: "all",
    })

    const eventId = response.data.id!
    const meetingLink =
      response.data.conferenceData?.entryPoints?.find(
        (e) => e.entryPointType === "video",
      )?.uri ??
      response.data.hangoutLink ??
      response.data.htmlLink!

    this.logger.log(
      `Created calendar event ${eventId} with Meet link: ${meetingLink}`,
    )

    return { eventId, meetingLink }
  }

  async deleteEvent(eventId: string): Promise<void> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID || "primary"

    await this.calendar.events.delete({
      calendarId,
      eventId,
      sendUpdates: "all",
    })

    this.logger.log(`Deleted calendar event ${eventId}`)
  }

  async updateAttendees(eventId: string, emails: string[]): Promise<void> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID || "primary"

    await this.calendar.events.patch({
      calendarId,
      eventId,
      requestBody: {
        attendees: this.buildAttendees(emails),
      },
      sendUpdates: "all",
    })

    this.logger.log(
      `Updated attendees for calendar event ${eventId} (${emails.length} attendees)`,
    )
  }

  async updateEvent(args: UpdateCalendarEventArgs): Promise<void> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID || "primary"

    const requestBody: Record<string, any> = {}
    if (args.summary) requestBody.summary = args.summary
    if (args.start) {
      requestBody.start = {
        dateTime: args.start.toISOString(),
        timeZone: "Africa/Algiers",
      }
    }
    if (args.end) {
      requestBody.end = {
        dateTime: args.end.toISOString(),
        timeZone: "Africa/Algiers",
      }
    }
    if (args.attendees) {
      requestBody.attendees = this.buildAttendees(args.attendees)
    }

    await this.calendar.events.patch({
      calendarId,
      eventId: args.eventId,
      requestBody,
      sendUpdates: "all",
    })

    this.logger.log(`Updated calendar event ${args.eventId}`)
  }

  private buildAttendees(emails: string[] = []) {
    const configuredOwner = process.env.GOOGLE_CALENDAR_OWNER_EMAIL?.trim()
    const uniqueEmails = [
      ...new Set([configuredOwner, ...emails].filter(Boolean) as string[]),
    ]

    return uniqueEmails.map((email) => ({ email }))
  }
}
