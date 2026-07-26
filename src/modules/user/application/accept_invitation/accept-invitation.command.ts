import { IsNotEmpty, IsString } from "class-validator"

export class AcceptInvitationCommand {
  @IsNotEmpty()
  @IsString()
  readonly googleToken: string

  @IsNotEmpty()
  @IsString()
  readonly invitationId: string

  constructor(invitationId: string, googleToken: string) {
    this.invitationId = invitationId
    this.googleToken = googleToken
  }
}
