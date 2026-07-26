import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Course } from "../../../../domain/course/course"
import { LessonReorderedEvent } from "../../../../domain/course/events/course.events"
import { CourseModule } from "../../../../domain/course_module/course-module"
import { Lesson } from "../../../../domain/lesson/lesson"
import { ChangeLessonPositionCommand } from "./change-lesson-position.command"
import { ChangeLessonPositionHandler } from "./change-lesson-position.handler"

const courseId = new Types.ObjectId().toString()
const moduleId = new Types.ObjectId().toString()

const createMockLesson = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Lesson.create({
      contentURL: "https://blob.azure.com/content",
      id: new Types.ObjectId().toString(),
      moduleId,
      title: "Lesson",
      ...overrides,
    }),
  )
}

const createMockModule = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    CourseModule.create({
      courseId,
      id: moduleId,
      title: "Module 1",
      ...overrides,
    }),
  )
}

const createMockCourse = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Course.create({
      description: "Desc",
      id: courseId,
      title: "Test Course",
      ...overrides,
    }),
  )
}

describe("ChangeLessonPositionHandler", () => {
  let handler: ChangeLessonPositionHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findById: jest.fn(),
      findLessonById: jest.fn(),
      findLessonsByModuleId: jest.fn(),
      findModuleById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new ChangeLessonPositionHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should move a lesson to position 0 (first)", async () => {
      const lesA = await createMockLesson({ id: "a", nextLessonId: "b" })
      const lesB = await createMockLesson({ id: "b", previousLessonId: "a" })
      const mod = await createMockModule()
      const course = await createMockCourse()

      courseRepository.findLessonById.mockImplementation((id: string) => {
        const map: any = { a: lesA, b: lesB }
        return Effect.succeed(map[id] ?? null)
      })
      courseRepository.findLessonsByModuleId.mockReturnValue(
        Effect.succeed([lesA, lesB]),
      )
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new ChangeLessonPositionCommand("b", 0)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveLesson).toHaveBeenCalled()
      expect(courseRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should no-op when target position is outside the list but resolves to current position", async () => {
      const lesA = await createMockLesson({ id: "a", nextLessonId: "b" })
      const lesB = await createMockLesson({ id: "b", previousLessonId: "a" })

      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesB))
      courseRepository.findLessonsByModuleId.mockReturnValue(
        Effect.succeed([lesA, lesB]),
      )

      const command = new ChangeLessonPositionCommand("b", 2)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
      expect(courseRepository.save).not.toHaveBeenCalled()
    })
  })

  describe("domain events", () => {
    it("should emit LessonReorderedEvent via Course aggregate", async () => {
      const lesA = await createMockLesson({ id: "a", nextLessonId: "b" })
      const lesB = await createMockLesson({ id: "b", previousLessonId: "a" })
      const mod = await createMockModule()
      const course = await createMockCourse()

      courseRepository.findLessonById.mockImplementation((id: string) => {
        const map: any = { a: lesA, b: lesB }
        return Effect.succeed(map[id] ?? null)
      })
      courseRepository.findLessonsByModuleId.mockReturnValue(
        Effect.succeed([lesA, lesB]),
      )
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new ChangeLessonPositionCommand("b", 0)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const events = savedCourse.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(LessonReorderedEvent)
      expect(events[0].lessonId).toBe("b")
      expect(events[0].moduleId).toBe(moduleId)
    })
  })

  describe("failure cases", () => {
    it("should fail when lesson does not exist", async () => {
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(null))

      const command = new ChangeLessonPositionCommand("nonexistent", 0)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })
  })
})
