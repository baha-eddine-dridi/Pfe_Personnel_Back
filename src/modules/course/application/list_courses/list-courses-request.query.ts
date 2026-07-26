import { Type } from "class-transformer"
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Min,
} from "class-validator"

export class ListCoursesRequestQuery {
  @IsMongoId()
  @IsOptional()
  categoryId?: string

  @IsInt()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  offset = 0

  @IsOptional()
  @IsString()
  query?: string

  @IsInt()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  size = 20

  @IsIn([1, -1])
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  sort: -1 | 1 = 1

  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  includeDrafts = false
}
