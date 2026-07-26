import { IsIn, IsOptional, IsString } from "class-validator"

export class UpdateUserCommand {
  @IsOptional()
  @IsString()
  readonly fullName?: string

  @IsIn(["active", "suspended"])
  @IsOptional()
  readonly status?: string

  @IsString()
  readonly userId: string

  constructor(userId: string, fullName?: string, status?: string) {
    this.userId = userId
    this.fullName = fullName
    this.status = status
  }
}
