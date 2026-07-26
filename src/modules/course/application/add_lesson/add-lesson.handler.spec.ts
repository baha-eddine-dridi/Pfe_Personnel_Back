import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Course } from "../../../../domain/course/course"
import { LessonAddedEvent } from "../../../../domain/course/events/course.events"
import { CourseModule } from "../../../../domain/course_module/course-module"
import { Lesson } from "../../../../domain/lesson/lesson"
import { AddLessonCommand } from "./add-lesson.command"
import { AddLessonHandler } from "./add-lesson.handler"

const courseId = new Types.ObjectId().toString()
const moduleId = new Types.ObjectId().toString()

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

describe("AddLessonHandler", () => {
  let handler: AddLessonHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findById: jest.fn(),
      findLessonsByModuleId: jest.fn().mockReturnValue(Effect.succeed([])),
      findModuleById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new AddLessonHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should create a lesson and link it to the module and course", async () => {
      const mod = await createMockModule()
      const course = await createMockCourse()

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddLessonCommand(
        moduleId,
        "Lesson 1",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isSuccess(exit)).toBe(true)
      expect(courseRepository.saveLesson).toHaveBeenCalledTimes(1)
      expect(courseRepository.saveModule).toHaveBeenCalledTimes(1)
      expect(courseRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should increment module lessonsCount", async () => {
      const mod = await createMockModule({ lessonsCount: 2 })
      const course = await createMockCourse()

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddLessonCommand(
        moduleId,
        "Lesson 1",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedModule = courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().lessonsCount).toBe(3)
    })

    it("should increment course lessonsCount", async () => {
      const mod = await createMockModule()
      const course = await createMockCourse({ lessonsCount: 5 })

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddLessonCommand(
        moduleId,
        "Lesson 1",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().lessonsCount).toBe(6)
    })

    it("should return created lesson data", async () => {
      const mod = await createMockModule()
      const course = await createMockCourse()

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddLessonCommand(
        moduleId,
        "Lesson 1",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isSuccess(exit)).toBe(true)
      if (Exit.isSuccess(exit)) {
        expect(exit.value).toHaveProperty("lessonId")
        expect(exit.value).toHaveProperty("moduleId", moduleId)
        expect(exit.value).toHaveProperty("title", "Lesson 1")
      }
    })

    it("should append lesson after the current tail lesson", async () => {
      const mod = await createMockModule()
      const course = await createMockCourse()
      const tailLessonId = new Types.ObjectId().toString()
      const tailLesson = await Effect.runPromise(
        Lesson.create({
          contentURL: "https://blob.azure.com/previous",
          id: tailLessonId,
          moduleId,
          title: "Previous Tail",
        }),
      )

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))
      courseRepository.findLessonsByModuleId.mockReturnValue(
        Effect.succeed([tailLesson]),
      )

      const command = new AddLessonCommand(
        moduleId,
        "Lesson 2",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedLesson: Lesson = courseRepository.saveLesson.mock.calls[0][0]
      expect(savedLesson.toPrimitives().previousLessonId).toBe(tailLessonId)

      const updatedTail: Lesson = courseRepository.saveLesson.mock.calls[1][0]
      expect(updatedTail.toPrimitives().nextLessonId).toBe(
        savedLesson.toPrimitives().id,
      )
    })
  })

  describe("failure cases", () => {
    it("should fail when module does not exist", async () => {
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(null))

      const command = new AddLessonCommand(
        "nonexistent",
        "Lesson 1",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })

    it("should fail when course does not exist", async () => {
      const mod = await createMockModule()
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new AddLessonCommand(
        moduleId,
        "Lesson 1",
        "https://blob.azure.com/content",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })
  })
})
