import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { CourseModule } from "../../../../domain/course_module/course-module"
import { RenameModuleCommand } from "./rename-module.command"
import { RenameModuleHandler } from "./rename-module.handler"

const createMockModule = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    CourseModule.create({
      courseId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      title: "Old Title",
      ...overrides,
    }),
  )
}

describe("RenameModuleHandler", () => {
  let handler: RenameModuleHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findModuleById: jest.fn(),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new RenameModuleHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should rename the module and persist it", async () => {
      const mod = await createMockModule()
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new RenameModuleCommand(
        mod.toPrimitives().id,
        "New Title",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).toHaveBeenCalledTimes(1)
      const savedModule: CourseModule =
        courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().title).toBe("New Title")
    })

    it("should not change moduleId or courseId when renaming", async () => {
      const mod = await createMockModule()
      const { courseId, id } = mod.toPrimitives()
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new RenameModuleCommand(id, "New Title")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedModule: CourseModule =
        courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().id).toBe(id)
      expect(savedModule.toPrimitives().courseId).toBe(courseId)
    })

    it("should preserve linked neighbors when renaming", async () => {
      const prevId = new Types.ObjectId().toString()
      const nextId = new Types.ObjectId().toString()
      const mod = await createMockModule({
        nextModuleId: nextId,
        previousModuleId: prevId,
      })
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new RenameModuleCommand(mod.toPrimitives().id, "Renamed")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedModule: CourseModule =
        courseRepository.saveModule.mock.calls[0][0]
      expect(savedModule.toPrimitives().previousModuleId).toBe(prevId)
      expect(savedModule.toPrimitives().nextModuleId).toBe(nextId)
    })
  })

  describe("failure cases", () => {
    it("should fail when module does not exist", async () => {
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(null))

      const command = new RenameModuleCommand("nonexistent-id", "New Title")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveModule).not.toHaveBeenCalled()
    })
  })
})
