import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Course, CourseSchema } from "database/mongodb/models/course"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  Module as CourseModuleDocument,
  ModuleSchema,
} from "database/mongodb/models/module"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import { User, UserSchema } from "database/mongodb/models/user"
import { Voucher, VoucherSchema } from "database/mongodb/models/voucher"
import { Repositories, UseCases } from "src/utils/constants"

import { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import { GenerateVoucherController } from "./generate-voucher.controller"
import { GenerateVoucherHandler } from "./generate-voucher.handler"

@Module({
  controllers: [GenerateVoucherController],
  imports: [
    MongooseModule.forFeature([
      { name: Voucher.name, schema: VoucherSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Course.name, schema: CourseSchema },
      { name: CourseModuleDocument.name, schema: ModuleSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [
    VoucherRepository,
    { provide: Repositories.VOUCHER, useExisting: VoucherRepository },
    CourseRepository,
    { provide: Repositories.COURSE, useExisting: CourseRepository },
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    { provide: UseCases.GENERATE_VOUCHER, useClass: GenerateVoucherHandler },
  ],
})
export class GenerateVoucherModule {}
