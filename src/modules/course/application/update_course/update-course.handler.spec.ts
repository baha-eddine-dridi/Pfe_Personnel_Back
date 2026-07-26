import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Course } from "../../../../domain/course/course"
import { CourseUpdatedEvent } from "../../../../domain/course/events/course.events"
import { UpdateCourseCommand } from "./update-course.command"
import { UpdateCourseHandler } from "./update-course.handler"

const createMockCourse = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Course.create({
      description: "Original Description",
      id: new Types.ObjectId().toString(),
      title: "Original Title",
      ...overrides,
    }),
  )
}

describe("UpdateCourseHandler", () => {
  let handler: UpdateCourseHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new UpdateCourseHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should update course title", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(course.id, "New Title")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().title).toBe("New Title")
    })

    it("should update course description", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(course.id, undefined, "New Desc")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().description).toBe("New Desc")
    })

    it("should update course coverUrl", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(
        course.id,
        undefined,
        undefined,
        "https://blob.azure.com/new.jpg",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().coverURL).toBe(
        "https://blob.azure.com/new.jpg",
      )
    })

    it("should update course category, price, and rate", async () => {
      const course = await createMockCourse()
      const categoryId = new Types.ObjectId().toString()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(
        course.id,
        undefined,
        undefined,
        undefined,
        categoryId,
        180,
        4.5,
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const primitives = savedCourse.toPrimitives()
      expect(primitives.categoryId).toBe(categoryId)
      expect(primitives.price).toBe(180)
      expect(primitives.rate).toBe(4.5)
    })

    it("should preserve unchanged fields", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(course.id, "New Title")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().description).toBe(
        "Original Description",
      )
    })

    it("should return courseId, title, and description", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(course.id, "Updated")
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.courseId).toBe(course.id)
      expect(result.title).toBe("Updated")
    })
  })

  describe("domain events", () => {
    it("should emit CourseUpdatedEvent via aggregate", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new UpdateCourseCommand(course.id, "New Title")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const events = savedCourse.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(CourseUpdatedEvent)
      expect(events[0].courseId).toBe(course.id)
    })
  })

  describe("failure cases", () => {
    it("should fail when course does not exist", async () => {
      courseRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new UpdateCourseCommand("nonexistent-id", "Title")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.save).not.toHaveBeenCalled()
    })
  })
})
