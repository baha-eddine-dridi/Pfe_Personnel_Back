import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { InvitationAlreadyAcceptedError } from "./errors/invitation-already-accepted"
import { InvitationDetailsValidationError } from "./errors/invitation-details-validation"
import { InvitationExpiredError } from "./errors/invitation-expired"

export type InvitationCreateInput = {
  email: string
  id: string
  invitedBy: string
  role: "admin" | "instructor" | "student"
}

export type InvitationFactoryResult = Effect.Effect<
  Invitation,
  InvitationDetailsValidationError,
  never
>

export type InvitationProps = {
  createdAt: Date
  email: string
  id: string
  invitedBy: string
  role: string
  status: InvitationStatus
  updatedAt: Date
}

export type InvitationStatus = "accepted" | "expired" | "pending"

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const InvitationCreateSchema = Schema.Struct({
  email: Schema.NonEmptyString.pipe(Schema.pattern(emailRegex)),
  id: Schema.NonEmptyString,
  invitedBy: Schema.NonEmptyString,
  role: Schema.Literal("admin", "instructor", "student"),
})

export class Invitation extends AggregateRoot {
  private constructor(private readonly props: InvitationProps) {
    super(props.id)
  }

  static create(input: InvitationCreateInput): InvitationFactoryResult {
    const decode = Schema.decode(InvitationCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()
        return new Invitation({
          createdAt: now,
          email: validated.email.trim().toLowerCase(),
          id: validated.id.trim(),
          invitedBy: validated.invitedBy.trim(),
          role: validated.role,
          status: "pending",
          updatedAt: now,
        })
      }),
      (parseError) =>
        new InvitationDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  static fromPrimitives(props: InvitationProps): Invitation {
    return new Invitation(props)
  }

  accept(): Effect.Effect<
    Invitation,
    InvitationAlreadyAcceptedError | InvitationExpiredError
  > {
    if (this.props.status === "accepted") {
      return Effect.fail(new InvitationAlreadyAcceptedError())
    }
    if (this.props.status === "expired") {
      return Effect.fail(new InvitationExpiredError())
    }
    return Effect.succeed(
      new Invitation({
        ...this.props,
        status: "accepted",
        updatedAt: new Date(),
      }),
    )
  }

  toPrimitives(): InvitationProps {
    return { ...this.props }
  }
}
