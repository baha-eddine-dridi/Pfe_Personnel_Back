import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Course } from "../../../../domain/course/course"
import { ModuleReorderedEvent } from "../../../../domain/course/events/course.events"
import { CourseModule } from "../../../../domain/course_module/course-module"
import { ChangeModulePositionCommand } from "./change-module-position.command"
import { ChangeModulePositionHandler } from "./change-module-position.handler"

const courseId = new Types.ObjectId().toString()

const createMockModule = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    CourseModule.create({
      courseId,
      id: new Types.ObjectId().toString(),
      title: "Module",
      ...overrides,
    }),
  )
}

const createMockCourse = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Course.create({
      description: "Desc",
      id: courseId,
      modulesCount: 3,
      title: "Test Course",
      ...overrides,
    }),
  )
}

describe("ChangeModulePositionHandler", () => {
  let handler: ChangeModulePositionHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findById: jest.fn(),
      findModuleById: jest.fn(),
      findModulesByCourseId: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new ChangeModulePositionHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should move a module to position 0 (first)", async () => {
      const modA = await createMockModule({ id: "a", nextModuleId: "b" })
      const modB = await createMockModule({
        id: "b",
        nextModuleId: "c",
        previousModuleId: "a",
      })
      const modC = await createMockModule({ id: "c", previousModuleId: "b" })
      const course = await createMockCourse()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        const map: any = { a: modA, b: modB, c: modC }
        return Effect.succeed(map[id] ?? null)
      })
      courseRepository.findModulesByCourseId.mockReturnValue(
        Effect.succeed([modA, modB, modC]),
      )
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new ChangeModulePositionCommand("c", 0)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).toHaveBeenCalled()
    })

    it("should persist course save after reorder", async () => {
      const modA = await createMockModule({ id: "a", nextModuleId: "b" })
      const modB = await createMockModule({ id: "b", previousModuleId: "a" })
      const course = await createMockCourse()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        const map: any = { a: modA, b: modB }
        return Effect.succeed(map[id] ?? null)
      })
      courseRepository.findModulesByCourseId.mockReturnValue(
        Effect.succeed([modA, modB]),
      )
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new ChangeModulePositionCommand("b", 0)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should no-op when target position is outside the list but resolves to current position", async () => {
      const modA = await createMockModule({ id: "a", nextModuleId: "b" })
      const modB = await createMockModule({ id: "b", previousModuleId: "a" })
      const course = await createMockCourse()

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(modB))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))
      courseRepository.findModulesByCourseId.mockReturnValue(
        Effect.succeed([modA, modB]),
      )

      const command = new ChangeModulePositionCommand("b", 2)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).not.toHaveBeenCalled()
      expect(courseRepository.save).not.toHaveBeenCalled()
    })
  })

  describe("domain events", () => {
    it("should emit ModuleReorderedEvent via Course aggregate", async () => {
      const modA = await createMockModule({ id: "a", nextModuleId: "b" })
      const modB = await createMockModule({ id: "b", previousModuleId: "a" })
      const course = await createMockCourse()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        const map: any = { a: modA, b: modB }
        return Effect.succeed(map[id] ?? null)
      })
      courseRepository.findModulesByCourseId.mockReturnValue(
        Effect.succeed([modA, modB]),
      )
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new ChangeModulePositionCommand("b", 0)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const events = savedCourse.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(ModuleReorderedEvent)
      expect(events[0].moduleId).toBe("b")
      expect(events[0].courseId).toBe(courseId)
    })
  })

  describe("failure cases", () => {
    it("should fail when module does not exist", async () => {
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(null))

      const command = new ChangeModulePositionCommand("nonexistent", 0)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveModule).not.toHaveBeenCalled()
    })

    it("should fail when course does not exist", async () => {
      const mod = await createMockModule({ id: "a" })
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findModulesByCourseId.mockReturnValue(
        Effect.succeed([mod]),
      )
      courseRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new ChangeModulePositionCommand("a", 0)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })
  })
})
