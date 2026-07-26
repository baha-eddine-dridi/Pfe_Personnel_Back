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

@Injectable()
export class GoogleCalendarService {
  private calendar: ReturnType<typeof google.calendar>
  private readonly logger = new Logger(GoogleCalendarService.name)

  constructor() {
    const auth = new google.auth.JWT({
      email: process.env.MEETINGS_CLIENT_EMAIL,
      key: readMeetingsPrivateKey(),
      scopes: ["https://www.googleapis.com/auth/calendar"],
      subject: process.env.MEETINGS_SUBJECT,
    })

    this.calendar = google.calendar({ auth, version: "v3" })
  }

  async createEvent(
    args: CreateCalendarEventArgs,
  ): Promise<CalendarEventResult> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID

    const response = await this.calendar.events.insert({
      calendarId,
      conferenceDataVersion: 1,
      requestBody: {
        attendees: [
          { email: "bahadridi441@gmail.com" },
          ...(args.attendees?.map((email) => ({ email })) ?? []),
        ],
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
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID

    await this.calendar.events.delete({
      calendarId,
      eventId,
      sendUpdates: "all",
    })

    this.logger.log(`Deleted calendar event ${eventId}`)
  }

  async updateAttendees(eventId: string, emails: string[]): Promise<void> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID

    const uniqueEmails = [...new Set(["bahadridi441@gmail.com", ...emails])]

    await this.calendar.events.patch({
      calendarId,
      eventId,
      requestBody: {
        attendees: uniqueEmails.map((email) => ({ email })),
      },
      sendUpdates: "all",
    })

    this.logger.log(
      `Updated attendees for calendar event ${eventId} (${uniqueEmails.length} attendees)`,
    )
  }

  async updateEvent(args: UpdateCalendarEventArgs): Promise<void> {
    const calendarId = process.env.DEFAULT_GOOGLE_CALENDAR_ID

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
      requestBody.attendees = [
        { email: "bahadridi441@gmail.com" },
        ...args.attendees.map((email) => ({ email })),
      ]
    }

    await this.calendar.events.patch({
      calendarId,
      eventId: args.eventId,
      requestBody,
      sendUpdates: "all",
    })

    this.logger.log(`Updated calendar event ${args.eventId}`)
  }
}
