import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { CourseModule } from "../../../../domain/course_module/course-module"
import { Lesson } from "../../../../domain/lesson/lesson"
import { DeleteLessonCommand } from "./delete-lesson.command"
import { DeleteLessonHandler } from "./delete-lesson.handler"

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
      lessonsCount: 3,
      title: "Module 1",
      ...overrides,
    }),
  )
}

describe("DeleteLessonHandler", () => {
  let handler: DeleteLessonHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      deleteLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      findLessonById: jest.fn(),
      findModuleById: jest.fn(),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new DeleteLessonHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should delete a standalone lesson (no neighbors)", async () => {
      const lesson = await createMockLesson({ id: "les-1" })
      const mod = await createMockModule()

      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new DeleteLessonCommand("les-1")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.deleteLesson).toHaveBeenCalledWith("les-1")
    })

    it("should decrement module lessonsCount", async () => {
      const lesson = await createMockLesson({ id: "les-1" })
      const mod = await createMockModule({ lessonsCount: 3 })

      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new DeleteLessonCommand("les-1")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedModule = courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().lessonsCount).toBe(2)
    })

    it("should relink previous neighbor when deleting middle lesson", async () => {
      const prevId = new Types.ObjectId().toString()
      const nextId = new Types.ObjectId().toString()
      const targetId = new Types.ObjectId().toString()

      const target = await createMockLesson({
        id: targetId,
        nextLessonId: nextId,
        previousLessonId: prevId,
      })
      const prev = await createMockLesson({
        id: prevId,
        nextLessonId: targetId,
      })
      const next = await createMockLesson({
        id: nextId,
        previousLessonId: targetId,
      })
      const mod = await createMockModule()

      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(target)) // initial lookup
        .mockReturnValueOnce(Effect.succeed(prev)) // previous neighbor
        .mockReturnValueOnce(Effect.succeed(next)) // next neighbor
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new DeleteLessonCommand(targetId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      // prev should now point to next, and next should now point to prev
      expect(courseRepository.saveLesson).toHaveBeenCalledTimes(2)

      const savedPrev = courseRepository.saveLesson.mock.calls[0][0]
      expect(savedPrev.toPrimitives().nextLessonId).toBe(nextId)

      const savedNext = courseRepository.saveLesson.mock.calls[1][0]
      expect(savedNext.toPrimitives().previousLessonId).toBe(prevId)
    })

    it("should clear next pointer of previous when deleting last lesson", async () => {
      const prevId = new Types.ObjectId().toString()
      const targetId = new Types.ObjectId().toString()

      const target = await createMockLesson({
        id: targetId,
        previousLessonId: prevId,
      })
      const prev = await createMockLesson({
        id: prevId,
        nextLessonId: targetId,
      })
      const mod = await createMockModule()

      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(target))
        .mockReturnValueOnce(Effect.succeed(prev))
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new DeleteLessonCommand(targetId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedPrev = courseRepository.saveLesson.mock.calls[0][0]
      expect(savedPrev.toPrimitives().nextLessonId).toBeUndefined()
    })

    it("should clear previous pointer of next when deleting first lesson", async () => {
      const nextId = new Types.ObjectId().toString()
      const targetId = new Types.ObjectId().toString()

      const target = await createMockLesson({
        id: targetId,
        nextLessonId: nextId,
      })
      const next = await createMockLesson({
        id: nextId,
        previousLessonId: targetId,
      })
      const mod = await createMockModule()

      courseRepository.findLessonById
        .mockReturnValueOnce(Effect.succeed(target))
        .mockReturnValueOnce(Effect.succeed(next))
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new DeleteLessonCommand(targetId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedNext = courseRepository.saveLesson.mock.calls[0][0]
      expect(savedNext.toPrimitives().previousLessonId).toBeUndefined()
    })
  })

  describe("failure cases", () => {
    it("should fail when lesson does not exist", async () => {
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(null))

      const command = new DeleteLessonCommand("nonexistent")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.deleteLesson).not.toHaveBeenCalled()
    })
  })
})
