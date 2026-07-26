import { IsIn, IsNotEmpty } from "class-validator"

export class ChangeUserRoleCommand {
  @IsIn(["admin", "instructor", "student"])
  @IsNotEmpty()
  readonly newRole: string

  @IsNotEmpty()
  readonly userId: string

  constructor(userId: string, newRole: string) {
    this.userId = userId
    this.newRole = newRole
  }
}
