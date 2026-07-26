import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { ValidateMongoId } from "../../../../pipes/validate-mongo-id"
import { CheckSubscriptionEligibilityQuery } from "./check-subscription-eligibility.query"

@Controller("courses")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student", "admin"))
export class CheckSubscriptionEligibilityController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":courseId/subscription-eligibility/:studentId")
  async checkEligibility(
    @Param("courseId", new ValidateMongoId()) courseId: string,
    @Param("studentId", new ValidateMongoId()) studentId: string,
  ) {
    return this.queryBus.execute(
      new CheckSubscriptionEligibilityQuery(studentId, courseId),
    )
  }
}
