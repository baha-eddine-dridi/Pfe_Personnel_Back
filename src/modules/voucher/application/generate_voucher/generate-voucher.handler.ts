import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseNotFoundError } from "../../../../domain/course/errors/course-not-found"
import { UserNotFoundError } from "../../../../domain/user/errors/user-not-found"
import { Voucher } from "../../../../domain/voucher/voucher"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import type { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import { GenerateVoucherCommand } from "./generate-voucher.command"

@CommandHandler(GenerateVoucherCommand)
export class GenerateVoucherHandler implements ICommandHandler<GenerateVoucherCommand> {
  constructor(
    @Inject(Repositories.VOUCHER)
    private readonly voucherRepository: VoucherRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: GenerateVoucherCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Verify course exists
      const course = yield* _(self.courseRepository.findById(command.courseId))
      if (!course) {
        return yield* _(
          Effect.fail(new CourseNotFoundError({ courseId: command.courseId })),
        )
      }

      // Verify student exists
      const user = yield* _(self.userRepository.getById(command.studentId))
      if (!user) {
        return yield* _(
          Effect.fail(new UserNotFoundError({ userId: command.studentId })),
        )
      }

      const voucher = yield* _(
        Voucher.generate({
          courseId: command.courseId,
          planId: command.planId,
          studentId: command.studentId,
          voucherRequestId: "standalone",
        }),
      )

      yield* _(self.voucherRepository.save(voucher))

      const data = voucher.toPrimitives()
      return {
        code: data.code,
        courseId: data.courseId,
        generatedAt: data.generatedAt,
        planId: data.planId,
        status: data.status,
        studentId: data.studentId,
        voucherId: data.id,
      }
    })
  }
}
