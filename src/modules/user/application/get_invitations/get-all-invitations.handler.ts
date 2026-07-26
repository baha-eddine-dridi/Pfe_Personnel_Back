import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage } from "mongoose"

import { Invitation as InvitationDocument } from "../../../../../database/mongodb/models/invitation"
import { GetAllInvitationsQuery } from "./get-all-invitations.query"

@QueryHandler(GetAllInvitationsQuery)
export class GetAllInvitationsHandler implements IQueryHandler<GetAllInvitationsQuery> {
  constructor(
    @InjectModel(InvitationDocument.name)
    private readonly invitationModel: Model<InvitationDocument>,
  ) {}

  async execute(_query: GetAllInvitationsQuery) {
    return this.invitationModel.aggregate(this.buildPipeline())
  }

  private buildPipeline(): PipelineStage[] {
    return [
      {
        $project: {
          _id: 0,
          createdAt: 1,
          email: 1,
          invitationId: { $toString: "$_id" },
          invitedBy: 1,
          role: 1,
          status: 1,
          updatedAt: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]
  }
}
