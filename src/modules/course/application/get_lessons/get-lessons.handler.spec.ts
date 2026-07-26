import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { CourseModule } from "../../../../domain/course_module/course-module"
import { Lesson } from "../../../../domain/lesson/lesson"
import { GetAllLessonsQuery } from "./get-all-lessons.query"
import { GetLessonByIdQuery } from "./get-lesson-by-id.query"
import {
  GetAllLessonsHandler,
  GetLessonByIdHandler,
  GetLessonsByCourseHandler,
  GetLessonsByModuleHandler,
} from "./get-lessons.handler"
import { GetLessonsByCourseQuery } from "./get-lessons-by-course.query"
import { GetLessonsByModuleQuery } from "./get-lessons-by-module.query"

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
      id: new Types.ObjectId().toString(),
      title: "Module",
      ...overrides,
    }),
  )
}

describe("GetAllLessonsHandler", () => {
  let handler: GetAllLessonsHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findAllLessons: jest.fn(),
    }
    handler = new GetAllLessonsHandler(courseRepository)
  })

  it("should return all lessons as primitives", async () => {
    const les1 = await createMockLesson({ id: "a", title: "Lesson A" })
    const les2 = await createMockLesson({ id: "b", title: "Lesson B" })
    courseRepository.findAllLessons.mockReturnValue(
      Effect.succeed([les1, les2]),
    )

    const effect = await handler.execute(new GetAllLessonsQuery())
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value).toHaveLength(2)
      expect(exit.value[0].id).toBe("a")
      expect(exit.value[1].id).toBe("b")
    }
  })

  it("should return empty array when no lessons exist", async () => {
    courseRepository.findAllLessons.mockReturnValue(Effect.succeed([]))

    const effect = await handler.execute(new GetAllLessonsQuery())
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value).toHaveLength(0)
    }
  })
})

describe("GetLessonByIdHandler", () => {
  let handler: GetLessonByIdHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findLessonById: jest.fn(),
    }
    handler = new GetLessonByIdHandler(courseRepository)
  })

  it("should return lesson primitives when found", async () => {
    const lesson = await createMockLesson({
      id: "les-1",
      title: "Found Lesson",
    })
    courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

    const effect = await handler.execute(new GetLessonByIdQuery("les-1"))
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value.id).toBe("les-1")
      expect(exit.value.title).toBe("Found Lesson")
    }
  })

  it("should fail when lesson does not exist", async () => {
    courseRepository.findLessonById.mockReturnValue(Effect.succeed(null))

    const effect = await handler.execute(new GetLessonByIdQuery("nonexistent"))
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isFailure(exit)).toBe(true)
  })
})

describe("GetLessonsByModuleHandler", () => {
  let handler: GetLessonsByModuleHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findLessonsByModuleId: jest.fn(),
    }
    handler = new GetLessonsByModuleHandler(courseRepository)
  })

  it("should return lessons for a given module", async () => {
    const les1 = await createMockLesson({ id: "a" })
    const les2 = await createMockLesson({ id: "b" })
    courseRepository.findLessonsByModuleId.mockReturnValue(
      Effect.succeed([les1, les2]),
    )

    const effect = await handler.execute(new GetLessonsByModuleQuery(moduleId))
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value).toHaveLength(2)
    }
  })

  it("should return empty array when module has no lessons", async () => {
    courseRepository.findLessonsByModuleId.mockReturnValue(Effect.succeed([]))

    const effect = await handler.execute(new GetLessonsByModuleQuery(moduleId))
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value).toHaveLength(0)
    }
  })
})

describe("GetLessonsByCourseHandler", () => {
  let handler: GetLessonsByCourseHandler
  let courseRepository: any

  beforeEach(() => {
    courseRepository = {
      findLessonsByCourseModules: jest.fn(),
      findModulesByCourseId: jest.fn(),
    }
    handler = new GetLessonsByCourseHandler(courseRepository)
  })

  it("should return lessons across all course modules", async () => {
    const mod1 = await createMockModule({ id: "m1" })
    const mod2 = await createMockModule({ id: "m2" })
    const les1 = await createMockLesson({ id: "a", moduleId: "m1" })
    const les2 = await createMockLesson({ id: "b", moduleId: "m2" })

    courseRepository.findModulesByCourseId.mockReturnValue(
      Effect.succeed([mod1, mod2]),
    )
    courseRepository.findLessonsByCourseModules.mockReturnValue(
      Effect.succeed([les1, les2]),
    )

    const effect = await handler.execute(new GetLessonsByCourseQuery(courseId))
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value).toHaveLength(2)
    }
  })

  it("should return empty array when course has no modules", async () => {
    courseRepository.findModulesByCourseId.mockReturnValue(Effect.succeed([]))

    const effect = await handler.execute(new GetLessonsByCourseQuery(courseId))
    const exit = await Effect.runPromiseExit(effect)

    expect(Exit.isSuccess(exit)).toBe(true)
    if (Exit.isSuccess(exit)) {
      expect(exit.value).toHaveLength(0)
    }
  })
})
