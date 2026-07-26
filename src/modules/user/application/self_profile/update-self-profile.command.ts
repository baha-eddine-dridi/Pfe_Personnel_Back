import { IsOptional, IsString } from "class-validator"

export class UpdateSelfProfileCommand {
  @IsOptional()
  @IsString()
  readonly avatarUrl?: string

  @IsOptional()
  @IsString()
  readonly fullName?: string

  @IsString()
  readonly userId: string

  constructor(userId: string, fullName?: string, avatarUrl?: string) {
    this.userId = userId
    this.fullName = fullName
    this.avatarUrl = avatarUrl
  }
}
