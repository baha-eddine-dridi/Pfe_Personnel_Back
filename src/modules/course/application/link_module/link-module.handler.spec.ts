import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { CourseModule } from "../../../../domain/course_module/course-module"
import { LinkModuleCommand } from "./link-module.command"
import { LinkModuleHandler } from "./link-module.handler"

const createMockModule = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    CourseModule.create({
      courseId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      title: "Module",
      ...overrides,
    }),
  )
}

describe("LinkModuleHandler", () => {
  let handler: LinkModuleHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findModuleById: jest.fn(),
      saveModule: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new LinkModuleHandler(courseRepository)
  })

  describe("happy path", () => {
    it("should link a nextModuleId to the module", async () => {
      const mod = await createMockModule()
      const nextMod = await createMockModule()
      const { id: moduleId } = mod.toPrimitives()
      const { id: nextModuleId } = nextMod.toPrimitives()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        if (id === moduleId) return Effect.succeed(mod)
        if (id === nextModuleId) return Effect.succeed(nextMod)
        return Effect.succeed(null)
      })

      const command = new LinkModuleCommand(moduleId, nextModuleId, undefined)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).toHaveBeenCalledTimes(1)
      const saved: CourseModule = courseRepository.saveModule.mock.calls[0][0]
      expect(saved.toPrimitives().nextModuleId).toBe(nextModuleId)
    })

    it("should link a previousModuleId to the module", async () => {
      const mod = await createMockModule()
      const prevMod = await createMockModule()
      const { id: moduleId } = mod.toPrimitives()
      const { id: previousModuleId } = prevMod.toPrimitives()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        if (id === moduleId) return Effect.succeed(mod)
        if (id === previousModuleId) return Effect.succeed(prevMod)
        return Effect.succeed(null)
      })

      const command = new LinkModuleCommand(
        moduleId,
        undefined,
        previousModuleId,
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.saveModule).toHaveBeenCalledTimes(1)
      const saved: CourseModule = courseRepository.saveModule.mock.calls[0][0]
      expect(saved.toPrimitives().previousModuleId).toBe(previousModuleId)
    })

    it("should unlink nextModuleId when null is passed", async () => {
      const nextId = new Types.ObjectId().toString()
      const mod = await createMockModule({ nextModuleId: nextId })
      const { id: moduleId } = mod.toPrimitives()

      courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

      const command = new LinkModuleCommand(moduleId, null as any, undefined)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const saved: CourseModule = courseRepository.saveModule.mock.calls[0][0]
      expect(saved.toPrimitives().nextModuleId).toBeUndefined()
    })
  })

  describe("failure cases", () => {
    it("should fail when the target module does not exist", async () => {
      courseRepository.findModuleById.mockReturnValue(Effect.succeed(null))

      const command = new LinkModuleCommand(
        "nonexistent-id",
        undefined,
        undefined,
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveModule).not.toHaveBeenCalled()
    })

    it("should fail when nextModuleId references a non-existent module", async () => {
      const mod = await createMockModule()
      const { id: moduleId } = mod.toPrimitives()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        if (id === moduleId) return Effect.succeed(mod)
        return Effect.succeed(null)
      })

      const command = new LinkModuleCommand(moduleId, "bad-next-id", undefined)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveModule).not.toHaveBeenCalled()
    })

    it("should fail when previousModuleId references a non-existent module", async () => {
      const mod = await createMockModule()
      const { id: moduleId } = mod.toPrimitives()

      courseRepository.findModuleById.mockImplementation((id: string) => {
        if (id === moduleId) return Effect.succeed(mod)
        return Effect.succeed(null)
      })

      const command = new LinkModuleCommand(moduleId, undefined, "bad-prev-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(courseRepository.saveModule).not.toHaveBeenCalled()
    })
  })
})
