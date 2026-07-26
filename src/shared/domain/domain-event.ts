/**
 * Base class for all Domain Events.
 * Each aggregate root collects events via collectEvent() and they are
 * dispatched by the repository after persistence.
 */
export abstract class DomainEvent {
  public readonly occurredAt: Date

  protected constructor(
    public readonly aggregateId: string,
    public readonly eventName: string,
    public readonly eventData: Record<string, unknown>,
  ) {
    this.occurredAt = new Date()
  }
}
