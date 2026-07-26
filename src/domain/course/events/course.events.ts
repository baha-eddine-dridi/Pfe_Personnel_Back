import { DomainEvent } from "../../../shared/domain/domain-event"

export class CourseCreatedEvent extends DomainEvent {
  constructor(readonly courseId: string) {
    super(courseId, "CourseCreated", { courseId })
  }
}

export class CourseDeletedEvent extends DomainEvent {
  constructor(readonly courseId: string) {
    super(courseId, "CourseDeleted", { courseId })
  }
}

export class CourseUpdatedEvent extends DomainEvent {
  constructor(readonly courseId: string) {
    super(courseId, "CourseUpdated", { courseId })
  }
}

export class LessonAddedEvent extends DomainEvent {
  constructor(
    readonly courseId: string,
    readonly lessonId: string,
    readonly moduleId: string,
  ) {
    super(courseId, "LessonAdded", { courseId, lessonId, moduleId })
  }
}

export class LessonReorderedEvent extends DomainEvent {
  constructor(
    readonly courseId: string,
    readonly lessonId: string,
    readonly moduleId: string,
  ) {
    super(courseId, "LessonReordered", { courseId, lessonId, moduleId })
  }
}

export class ModuleAddedEvent extends DomainEvent {
  constructor(
    readonly courseId: string,
    readonly moduleId: string,
  ) {
    super(courseId, "ModuleAdded", { courseId, moduleId })
  }
}

export class ModuleReorderedEvent extends DomainEvent {
  constructor(
    readonly courseId: string,
    readonly moduleId: string,
  ) {
    super(courseId, "ModuleReordered", { courseId, moduleId })
  }
}
