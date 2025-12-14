import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { MessagesModule } from '../messages/messages.module';

@Module({
  imports: [MessagesModule],
  providers: [SchedulerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}

