import { DomainEvent } from "../../../shared/domain/domain-event"

export class FollowUpReplayMadeAvailableEvent extends DomainEvent {
  constructor(
    readonly sessionId: string,
    readonly replayUrl: string,
  ) {
    super(sessionId, "FollowUpReplayMadeAvailable", { replayUrl, sessionId })
  }
}

export class FollowUpSessionCancelledEvent extends DomainEvent {
  constructor(
    readonly sessionId: string,
    readonly cohortId: string,
  ) {
    super(sessionId, "FollowUpSessionCancelled", { cohortId, sessionId })
  }
}

export class FollowUpSessionCompletedEvent extends DomainEvent {
  constructor(
    readonly sessionId: string,
    readonly cohortId: string,
  ) {
    super(sessionId, "FollowUpSessionCompleted", { cohortId, sessionId })
  }
}

export class FollowUpSessionRescheduledEvent extends DomainEvent {
  constructor(
    readonly sessionId: string,
    readonly cohortId: string,
    readonly previousDate: Date,
    readonly newDate: Date,
  ) {
    super(sessionId, "FollowUpSessionRescheduled", {
      cohortId,
      newDate: newDate.toISOString(),
      previousDate: previousDate.toISOString(),
      sessionId,
    })
  }
}

export class FollowUpSessionScheduledEvent extends DomainEvent {
  constructor(
    readonly sessionId: string,
    readonly cohortId: string,
    readonly scheduledAt: Date,
    readonly title: string,
    readonly meetingLink?: string,
  ) {
    super(sessionId, "FollowUpSessionScheduled", {
      cohortId,
      meetingLink,
      scheduledAt: scheduledAt.toISOString(),
      sessionId,
      title,
    })
  }
}
