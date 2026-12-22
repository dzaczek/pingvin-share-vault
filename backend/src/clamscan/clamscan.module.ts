import { forwardRef, Module } from "@nestjs/common";
import { FileModule } from "src/file/file.module";
import { ClamScanController } from "./clamscan.controller";
import { ClamScanService } from "./clamscan.service";

@Module({
  imports: [forwardRef(() => FileModule)],
  controllers: [ClamScanController],
  providers: [ClamScanService],
  exports: [ClamScanService],
})
export class ClamScanModule {}
