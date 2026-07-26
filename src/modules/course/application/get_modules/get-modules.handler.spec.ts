import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { CourseModule } from "../../../../domain/course_module/course-module"
import { GetAllModulesQuery } from "./get-all-modules.query"
import { GetModuleByIdQuery } from "./get-module-by-id.query"
import {
  GetAllModulesHandler,
  GetModuleByIdHandler,
  GetModulesByCourseHandler,
} from "./get-modules.handler"
import { GetModulesByCourseQuery } from "./get-modules-by-course.query"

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

describe("GetAllModulesHandler", () => {
  let handler: GetAllModulesHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findAllModules: jest.fn(),
    }
    handler = new GetAllModulesHandler(courseRepository)
  })

  it("should return all modules as primitives", async () => {
    const mod1 = await createMockModule({ title: "Module A" })
    const mod2 = await createMockModule({ title: "Module B" })
    courseRepository.findAllModules.mockReturnValue(
      Effect.succeed([mod1, mod2]),
    )

    const effect = await handler.execute()
    const result = await Effect.runPromise(effect)

    expect(result).toHaveLength(2)
    expect(result[0].title).toBe("Module A")
    expect(result[1].title).toBe("Module B")
  })

  it("should return an empty array when no modules exist", async () => {
    courseRepository.findAllModules.mockReturnValue(Effect.succeed([]))

    const effect = await handler.execute()
    const result = await Effect.runPromise(effect)

    expect(result).toEqual([])
  })
})

describe("GetModuleByIdHandler", () => {
  let handler: GetModuleByIdHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findModuleById: jest.fn(),
    }
    handler = new GetModuleByIdHandler(courseRepository)
  })

  it("should return module primitives when module exists", async () => {
    const mod = await createMockModule({ title: "Target Module" })
    const { id } = mod.toPrimitives()
    courseRepository.findModuleById.mockReturnValue(Effect.succeed(mod))

    const query = new GetModuleByIdQuery(id)
    const effect = await handler.execute(query)
    const result = await Effect.runPromise(effect)

    expect(result.id).toBe(id)
    expect(result.title).toBe("Target Module")
  })

  it("should fail when module does not exist", async () => {
    courseRepository.findModuleById.mockReturnValue(Effect.succeed(null))

    const query = new GetModuleByIdQuery("nonexistent-id")
    const effect = await handler.execute(query)
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isFailure(exit)).toBe(true)
  })
})

describe("GetModulesByCourseHandler", () => {
  let handler: GetModulesByCourseHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findModulesByCourseId: jest.fn(),
    }
    handler = new GetModulesByCourseHandler(courseRepository)
  })

  it("should return all modules for a given course", async () => {
    const courseId = new Types.ObjectId().toString()
    const mod1 = await createMockModule({ courseId, title: "Mod 1" })
    const mod2 = await createMockModule({ courseId, title: "Mod 2" })
    courseRepository.findModulesByCourseId.mockReturnValue(
      Effect.succeed([mod1, mod2]),
    )

    const query = new GetModulesByCourseQuery(courseId)
    const effect = await handler.execute(query)
    const result = await Effect.runPromise(effect)

    expect(result).toHaveLength(2)
    expect(result.every((m: any) => m.courseId === courseId)).toBe(true)
  })

  it("should return an empty array when course has no modules", async () => {
    const courseId = new Types.ObjectId().toString()
    courseRepository.findModulesByCourseId.mockReturnValue(Effect.succeed([]))

    const query = new GetModulesByCourseQuery(courseId)
    const effect = await handler.execute(query)
    const result = await Effect.runPromise(effect)

    expect(result).toEqual([])
  })
})
