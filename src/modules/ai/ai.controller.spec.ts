import { BadRequestException, UnauthorizedException } from "@nestjs/common"
import { Types } from "mongoose"

import { AiController } from "./ai.controller"

describe("AiController", () => {
  const service = {
    buildLessonContext: jest.fn(),
  }
  const controller = new AiController(service as any)

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("rejects invalid lesson id", async () => {
    await expect(
      controller.getInternalLessonContext({ lessonId: "invalid" }, {
        jwtPayload: { userId: new Types.ObjectId().toString() },
      } as any),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it("rejects missing authenticated user", async () => {
    await expect(
      controller.getInternalLessonContext(
        { lessonId: new Types.ObjectId().toString() },
        { jwtPayload: {} } as any,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it("passes authenticated user and lesson id to context service", async () => {
    const lessonId = new Types.ObjectId().toString()
    const userId = new Types.ObjectId().toString()
    service.buildLessonContext.mockResolvedValue({
      allowed: true,
      lessonId,
      userId,
    })

    const result = await controller.getInternalLessonContext({ lessonId }, {
      raw: { jwtPayload: { userId } },
    } as any)

    expect(service.buildLessonContext).toHaveBeenCalledWith(userId, lessonId)
    expect(result).toEqual({ allowed: true, lessonId, userId })
  })
})
