import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Course } from "../../../../domain/course/course"
import { CourseModule } from "../../../../domain/course_module/course-module"
import { DeleteModuleCommand } from "./delete-module.command"
import { DeleteModuleHandler } from "./delete-module.handler"

const createMockModule = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    CourseModule.create({
      courseId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      title: "Module 1",
      ...overrides,
    }),
  )
}

const createMockCourse = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Course.create({
      description: "Desc",
      id: new Types.ObjectId().toString(),
      modulesCount: 2,
      title: "Test Course",
      ...overrides,
    }),
  )
}

describe("DeleteModuleHandler", () => {
  let handler: DeleteModuleHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      deleteModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      deleteLessonsByModuleId: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      findById: jest.fn(),
      findModuleById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new DeleteModuleHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should delete a standalone module", async () => {
      const mod = await createMockModule()
      const course = await createMockCourse({ id: mod.toPrimitives().courseId })
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new DeleteModuleCommand(mod.toPrimitives().id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.deleteModule).toHaveBeenCalledWith(
        mod.toPrimitives().id,
      )
    })

    it("should decrement course modulesCount", async () => {
      const mod = await createMockModule()
      const course = await createMockCourse({
        id: mod.toPrimitives().courseId,
        modulesCount: 3,
      })
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new DeleteModuleCommand(mod.toPrimitives().id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCourse = courseRepository.save.mock.calls[0][0]
      expect(savedCourse.toPrimitives().modulesCount).toBe(2)
    })

    it("should relink previous neighbor when deleting middle module", async () => {
      const prevId = new Types.ObjectId().toString()
      const nextId = new Types.ObjectId().toString()
      const modId = new Types.ObjectId().toString()
      const courseId = new Types.ObjectId().toString()

      const mod = await createMockModule({
        courseId,
        id: modId,
        nextModuleId: nextId,
        previousModuleId: prevId,
      })
      const prevMod = await createMockModule({
        courseId,
        id: prevId,
        nextModuleId: modId,
      })
      const nextMod = await createMockModule({
        courseId,
        id: nextId,
        previousModuleId: modId,
      })
      const course = await createMockCourse({ id: courseId })

      courseRepository.findModuleById
        .mockReturnValueOnce(Effect.succeed(mod))
        .mockReturnValueOnce(Effect.succeed(prevMod))
        .mockReturnValueOnce(Effect.succeed(nextMod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new DeleteModuleCommand(modId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).toHaveBeenCalledTimes(2)
    })

    it("should soft delete active lessons that belong to the deleted module", async () => {
      const mod = await createMockModule()
      const moduleId = mod.toPrimitives().id
      const course = await createMockCourse({ id: mod.toPrimitives().courseId })

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))
      courseRepository.findById.mockReturnValue(Effect.succeed(course))

      const command = new DeleteModuleCommand(moduleId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.deleteLessonsByModuleId).toHaveBeenCalledWith(moduleId)
      expect(courseRepository.deleteModule).toHaveBeenCalledWith(moduleId)
    })
  })

  describe("failure cases", () => {
    it("should fail when module does not exist", async () => {
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(null))

      const command = new DeleteModuleCommand("nonexistent-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.deleteModule).not.toHaveBeenCalled()
    })
  })
})
