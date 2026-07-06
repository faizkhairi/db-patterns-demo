import { Module } from '@nestjs/common';
import { NPlusOneController } from './n-plus-one.controller';
import { NPlusOneService } from './n-plus-one.service';

@Module({ controllers: [NPlusOneController], providers: [NPlusOneService] })
export class NPlusOneModule {}
