import { Effect, Exit } from "effect"
import { Types } from "mongoose"
import { CourseCreatedEvent } from "src/domain/course/events/course.events"

import { CreateCourseCommand } from "./create-course.command"
import { CreateCourseHandler } from "./create-course.handler"

describe("CreateCourseHandler", () => {
  let handler: CreateCourseHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new CreateCourseHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should create a course with title and description", async () => {
      const command = new CreateCourseCommand("Test Course", "A description")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isSuccess(exit)).toBe(true)
      expect(courseRepository.save).toHaveBeenCalledTimes(1)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const primitives = savedCourse.toPrimitives()
      expect(primitives.title).toBe("Test Course")
      expect(primitives.description).toBe("A description")
    })

    it("should create a course with optional coverUrl", async () => {
      const command = new CreateCourseCommand(
        "Test Course",
        "Desc",
        "https://blob.azure.com/cover.jpg",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().coverURL).toBe(
        "https://blob.azure.com/cover.jpg",
      )
    })

    it("should return courseId, title, and description", async () => {
      const command = new CreateCourseCommand("My Course", "My Desc")
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result).toHaveProperty("courseId")
      expect(result.title).toBe("My Course")
      expect(result.description).toBe("My Desc")
    })

    it("should initialize counters to zero", async () => {
      const command = new CreateCourseCommand("Course", "Desc")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const primitives = savedCourse.toPrimitives()
      expect(primitives.modulesCount).toBe(0)
      expect(primitives.lessonsCount).toBe(0)
      expect(primitives.enrollmentsCount).toBe(0)
    })

    it("should create a course with category, price, and rate", async () => {
      const categoryId = new Types.ObjectId().toString()
      const command = new CreateCourseCommand(
        "Test Course",
        "Desc",
        undefined,
        categoryId,
        120,
        4.7,
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const primitives = savedCourse.toPrimitives()
      expect(primitives.categoryId).toBe(categoryId)
      expect(primitives.price).toBe(120)
      expect(primitives.rate).toBe(4.7)
    })
  })

  describe("domain events", () => {
    it("should emit CourseCreatedEvent via aggregate", async () => {
      const command = new CreateCourseCommand("Course", "Desc")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const events = savedCourse.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(CourseCreatedEvent)
      expect(events[0].courseId).toBe(savedCourse.id)
    })
  })

  describe("failure cases", () => {
    it("should fail when title is empty", async () => {
      const command = new CreateCourseCommand("", "Desc")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when description is empty", async () => {
      const command = new CreateCourseCommand("Title", "")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when rate is greater than 5", async () => {
      const command = new CreateCourseCommand(
        "Title",
        "Desc",
        undefined,
        undefined,
        100,
        5.1,
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.save).not.toHaveBeenCalled()
    })
  })
})
