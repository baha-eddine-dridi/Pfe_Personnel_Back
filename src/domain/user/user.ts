import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { UserDetailsValidationError } from "./errors/user-details-validation"
import { UserActivatedEvent } from "./events/user-activated.event"
import { UserRoleChangedEvent } from "./events/user-role-changed.event"
import { UserSuspendedEvent } from "./events/user-suspended.event"

export type UserCreateInput = {
  avatar: string
  createdAt?: Date
  deletedAt?: Date
  email: string
  fullName: string
  id: string
  provider: UserProvider
  role: string
  status?: UserStatus
  updatedAt?: Date
}

export type UserFactoryResult = Effect.Effect<
  User,
  UserDetailsValidationError,
  never
>

export type UserProps = {
  avatar: string
  createdAt: Date
  deletedAt?: Date
  email: string
  fullName: string
  id: string
  provider: UserProvider
  role: string
  status: UserStatus
  updatedAt: Date
}

export type UserProvider = "google"

export type UserStatus = "active" | "suspended"

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const UserCreateSchema = Schema.Struct({
  avatar: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  deletedAt: Schema.optional(Schema.DateFromSelf),
  email: Schema.NonEmptyString.pipe(Schema.pattern(emailRegex)),
  fullName: Schema.NonEmptyString,
  id: Schema.NonEmptyString,
  provider: Schema.Literal("google"),
  role: Schema.NonEmptyString,
  status: Schema.optional(Schema.Literal("active", "suspended")),
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class User extends AggregateRoot {
  private constructor(private readonly props: UserProps) {
    super(props.id)
  }

  static create(input: UserCreateInput): UserFactoryResult {
    const decode = Schema.decode(UserCreateSchema, { errors: "all" })

    const effect = decode(input)

    return Effect.mapError(
      Effect.map(effect, (validated) => {
        const now = new Date()

        const createdAt = validated.createdAt ?? now
        const updatedAt = validated.updatedAt ?? now
        const status = validated.status ?? "active"

        return new User({
          avatar: validated.avatar.trim(),
          createdAt,
          deletedAt: validated.deletedAt,
          email: validated.email.trim().toLowerCase(),
          fullName: validated.fullName.trim(),
          id: validated.id.trim(),
          provider: validated.provider,
          role: validated.role.trim(),
          status,
          updatedAt,
        })
      }),
      (parseError) =>
        new UserDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  activate(): User {
    if (this.props.status === "active") return this

    const activated = new User({
      ...this.props,
      status: "active",
      updatedAt: new Date(),
    })
    activated.collectEvent(new UserActivatedEvent(activated.id))
    return activated
  }

  changeRole(newRole: "admin" | "instructor" | "student"): User {
    if (this.props.role === newRole) return this

    const updated = new User({
      ...this.props,
      role: newRole,
      updatedAt: new Date(),
    })
    updated.collectEvent(
      new UserRoleChangedEvent(updated.id, this.props.role, newRole),
    )
    return updated
  }

  isActive(): boolean {
    return this.props.status === "active"
  }

  isSuspended(): boolean {
    return this.props.status === "suspended"
  }

  markDeleted(date: Date = new Date()): User {
    const deleted = new User({
      ...this.props,
      deletedAt: date,
      status: "suspended",
      updatedAt: date,
    })
    return deleted
  }

  suspend(): User {
    if (this.props.status === "suspended") return this

    const suspended = new User({
      ...this.props,
      status: "suspended",
      updatedAt: new Date(),
    })
    suspended.collectEvent(new UserSuspendedEvent(suspended.id))
    return suspended
  }

  toPrimitives() {
    return {
      avatar: this.props.avatar,
      createdAt: this.props.createdAt,
      deletedAt: this.props.deletedAt,
      email: this.props.email,
      fullName: this.props.fullName,
      id: this.props.id,
      provider: this.props.provider,
      role: this.props.role,
      status: this.props.status,
      updatedAt: this.props.updatedAt,
    }
  }

  withUpdatedProfile(input: {
    fullName?: string
    status?: "active" | "suspended"
  }): User {
    return new User({
      ...this.props,
      fullName: input.fullName ? input.fullName.trim() : this.props.fullName,
      status: input.status ?? this.props.status,
      updatedAt: new Date(),
    })
  }

  withUpdatedSelfProfile(input: { avatar?: string; fullName?: string }): User {
    return new User({
      ...this.props,
      avatar: input.avatar ? input.avatar.trim() : this.props.avatar,
      fullName: input.fullName ? input.fullName.trim() : this.props.fullName,
      updatedAt: new Date(),
    })
  }
}
