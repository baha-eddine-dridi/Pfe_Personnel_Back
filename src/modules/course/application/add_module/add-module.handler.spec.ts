import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Course } from "../../../../domain/course/course"
import { ModuleAddedEvent } from "../../../../domain/course/events/course.events"
import { CourseModule } from "../../../../domain/course_module/course-module"
import { AddModuleCommand } from "./add-module.command"
import { AddModuleHandler } from "./add-module.handler"

const createMockCourse = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Course.create({
      description: "Desc",
      id: new Types.ObjectId().toString(),
      modulesCount: 0,
      title: "Test Course",
      ...overrides,
    }),
  )
}

describe("AddModuleHandler", () => {
  let handler: AddModuleHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findById: jest.fn(),
      findModulesByCourseId: jest.fn().mockReturnValue(Effect.succeed([])),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new AddModuleHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should create a module and return its id and title", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddModuleCommand(course.id, "Module 1")
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.title).toBe("Module 1")
      expect(result.courseId).toBe(course.id)
      expect(typeof result.moduleId).toBe("string")
    })

    it("should save the new module via saveModule", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddModuleCommand(course.id, "Module 1")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).toHaveBeenCalledTimes(1)
      const savedModule: CourseModule =
        courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().title).toBe("Module 1")
    })

    it("should update the course via save to register the new module", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddModuleCommand(course.id, "Module 1")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should append module after the current tail", async () => {
      const course = await createMockCourse()
      const tailId = new Types.ObjectId().toString()
      const tail = await Effect.runPromise(
        CourseModule.create({
          courseId: course.id,
          id: tailId,
          title: "Previous Tail",
        }),
      )
      courseRepository.findById.mockReturnValue(Effect.succeed(course))
      courseRepository.findModulesByCourseId.mockReturnValue(
        Effect.succeed([tail]),
      )

      const command = new AddModuleCommand(course.id, "Module 2")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedModule: CourseModule =
        courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().previousModuleId).toBe(tailId)

      const updatedTail: CourseModule = courseRepository.saveModule.mock.calls[1][0]
      expect(updatedTail.toPrimitives().nextModuleId).toBe(
        savedModule.toPrimitives().id,
      )
    })
  })

  describe("domain events", () => {
    it("should emit ModuleAddedEvent via Course aggregate", async () => {
      const course = await createMockCourse()
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new AddModuleCommand(course.id, "Module 1")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      const events = savedCourse.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(ModuleAddedEvent)
      expect(events[0].courseId).toBe(course.id)
    })
  })

  describe("failure cases", () => {
    it("should fail when course does not exist", async () => {
      courseRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new AddModuleCommand("nonexistent-id", "Module 1")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveModule).not.toHaveBeenCalled()
    })
  })
})
