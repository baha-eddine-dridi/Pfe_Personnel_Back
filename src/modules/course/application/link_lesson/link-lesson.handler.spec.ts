import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Lesson } from "../../../../domain/lesson/lesson"
import { LinkLessonCommand } from "./link-lesson.command"
import { LinkLessonHandler } from "./link-lesson.handler"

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

describe("LinkLessonHandler", () => {
  let handler: LinkLessonHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findLessonById: jest.fn(),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new LinkLessonHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should link a lesson to a next lesson", async () => {
      const lesA = await createMockLesson({ id: "a" })
      const lesB = await createMockLesson({ id: "b" })

      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(lesA))
        .mockReturnValueOnce(Effect.succeed(lesB))

      const command = new LinkLessonCommand("a", "b", undefined)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().nextLessonId).toBe("b")
    })

    it("should link a lesson to a previous lesson", async () => {
      const lesA = await createMockLesson({ id: "a" })
      const lesB = await createMockLesson({ id: "b" })

      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(lesB))
        .mockReturnValueOnce(Effect.succeed(lesA))

      const command = new LinkLessonCommand("b", undefined, "a")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().previousLessonId).toBe("a")
    })

    it("should link both next and previous in one call", async () => {
      const lesA = await createMockLesson({ id: "a" })
      const lesB = await createMockLesson({ id: "b" })
      const lesC = await createMockLesson({ id: "c" })

      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(lesB))
        .mockReturnValueOnce(Effect.succeed(lesC))
        .mockReturnValueOnce(Effect.succeed(lesA))

      const command = new LinkLessonCommand("b", "c", "a")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().nextLessonId).toBe("c")
      expect(saved.toPrimitives().previousLessonId).toBe("a")
    })

    it("should unlink next by passing empty string", async () => {
      const lesson = await createMockLesson({ id: "a", nextLessonId: "b" })

      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new LinkLessonCommand("a", "", undefined)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().nextLessonId).toBeUndefined()
    })
  })

  describe("failure cases", () => {
    it("should fail when lesson does not exist", async () => {
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(null))

      const command = new LinkLessonCommand("nonexistent", "b")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })

    it("should fail when linked next lesson does not exist", async () => {
      const lesson = await createMockLesson({ id: "a" })
      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(lesson))
        .mockReturnValueOnce(Effect.succeed(null))

      const command = new LinkLessonCommand("a", "nonexistent")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })

    it("should fail when linked previous lesson does not exist", async () => {
      const lesson = await createMockLesson({ id: "a" })
      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(lesson))
        .mockReturnValueOnce(Effect.succeed(null))

      const command = new LinkLessonCommand("a", undefined, "nonexistent")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })
  })
})
