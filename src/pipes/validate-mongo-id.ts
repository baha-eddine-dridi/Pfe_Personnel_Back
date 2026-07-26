import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from "@nestjs/common"
import { Types } from "mongoose"
import { ErrorCode } from "src/utils/constants"

@Injectable()
export class ValidateMongoId implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata): Types.ObjectId {
    const validObjectId = Types.ObjectId.isValid(value)
    if (!validObjectId) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_INPUT,
        payload: {
          [metadata.data!]: {
            failureType: "IsNotMongoId",
            property: metadata.data,
          },
        },
      })
    }

    return value
  }
}
