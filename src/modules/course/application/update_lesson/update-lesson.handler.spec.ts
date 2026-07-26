import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Lesson } from "../../../../domain/lesson/lesson"
import { UpdateLessonCommand } from "./update-lesson.command"
import { UpdateLessonHandler } from "./update-lesson.handler"

const moduleId = new Types.ObjectId().toString()

const createMockLesson = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Lesson.create({
      contentURL: "https://blob.azure.com/original",
      id: new Types.ObjectId().toString(),
      moduleId,
      title: "Original Title",
      ...overrides,
    }),
  )
}

describe("UpdateLessonHandler", () => {
  let handler: UpdateLessonHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findLessonById: jest.fn(),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new UpdateLessonHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should update lesson title", async () => {
      const lesson = await createMockLesson({ id: "les-1" })
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new UpdateLessonCommand("les-1", "New Title", undefined)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().title).toBe("New Title")
      expect(saved.toPrimitives().contentURL).toBe(
        "https://blob.azure.com/original",
      )
    })

    it("should update lesson contentURL", async () => {
      const lesson = await createMockLesson({ id: "les-1" })
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new UpdateLessonCommand(
        "les-1",
        undefined,
        "https://blob.azure.com/new",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().contentURL).toBe("https://blob.azure.com/new")
      expect(saved.toPrimitives().title).toBe("Original Title")
    })

    it("should update both title and contentURL", async () => {
      const lesson = await createMockLesson({ id: "les-1" })
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new UpdateLessonCommand(
        "les-1",
        "New Title",
        "https://blob.azure.com/new",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved = courseRepository.saveLesson.mock.calls[0][0]
      expect(saved.toPrimitives().title).toBe("New Title")
      expect(saved.toPrimitives().contentURL).toBe("https://blob.azure.com/new")
    })
  })

  describe("failure cases", () => {
    it("should fail when lesson does not exist", async () => {
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(null))

      const command = new UpdateLessonCommand("nonexistent", "Title")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })
  })
})
