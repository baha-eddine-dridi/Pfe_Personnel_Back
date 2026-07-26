import { DomainEvent } from "./domain-event"

/**
 * Base class for all Aggregate Roots.
 *
 * An Aggregate Root is the "gatekeeper" of a cluster of related objects (entities/value objects).
 * All changes to anything inside the aggregate MUST go through this root — no outside code
 * should directly modify child entities.
 *
 * It also collects domain events (things that happened) so they can be
 * published AFTER the aggregate is saved to the database.
 */
export abstract class AggregateRoot {
  // Read-only access to see what events are queued (useful for testing/debugging)
  get domainEvents(): ReadonlyArray<DomainEvent> {
    return this._domainEvents
  }

  // Stores events that haven't been dispatched yet (e.g. "StudentEnrolled", "PaymentProcessed")
  private _domainEvents: DomainEvent[] = []

  // The constructor is protected — only subclasses can call it (via super(id))
  // Every aggregate has a unique identity — this is the standard DDD pattern.
  // Subclasses pass it via super(props.id) so the base class owns the identity.
  protected constructor(public readonly id: string) {}

  // The repository calls this AFTER saving to the DB — it returns all pending events
  // and clears the list so they aren't dispatched twice
  pullDomainEvents(): DomainEvent[] {
    const events = [...this._domainEvents]
    this._domainEvents = []
    return events
  }

  // Subclasses call this inside their methods to record that something meaningful happened
  // e.g. this.collectEvent(new StudentEnrolledEvent(studentId, courseId))
  protected collectEvent(event: DomainEvent): void {
    this._domainEvents.push(event)
  }
}
