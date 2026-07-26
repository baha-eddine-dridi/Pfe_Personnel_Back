import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  BankTransfer,
  BankTransferSchema,
} from "database/mongodb/models/bank-transfer"

import { GetAllBankTransfersHandler } from "./get-all-bank-transfers.handler"
import { GetBankTransferByIdHandler } from "./get-bank-transfer-by-id.handler"
import { GetBankTransfersController } from "./get-bank-transfers.controller"

@Module({
  controllers: [GetBankTransfersController],
  imports: [
    MongooseModule.forFeature([
      { name: BankTransfer.name, schema: BankTransferSchema },
    ]),
  ],
  providers: [GetAllBankTransfersHandler, GetBankTransferByIdHandler],
})
export class GetBankTransfersModule {}
