import { IsEmail, IsIn, IsNotEmpty } from "class-validator"

export class InviteUserCommand {
  @IsEmail()
  @IsNotEmpty()
  readonly email: string

  readonly invitedBy: string

  @IsIn(["admin", "instructor", "student"])
  @IsNotEmpty()
  readonly role: string

  constructor(email: string, role: string, invitedBy: string) {
    this.email = email
    this.role = role
    this.invitedBy = invitedBy
  }
}
