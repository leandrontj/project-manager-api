import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types, type HydratedDocument } from 'mongoose';

import { User } from '../../users/schemas/user.schema';
import { TaskPriority, TaskStatus } from '../task.enums';

export type TaskDocument = HydratedDocument<Task>;

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}
@Schema({
  timestamps: true,
  optimisticConcurrency: true,
})
export class Task {
  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  title!: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  description!: string;

  @Prop({
    type: String,
    enum: Object.values(TaskStatus),
    required: true,
  })
  status!: TaskStatus;

  @Prop({
    type: String,
    enum: Object.values(TaskPriority),
    required: true,
  })
  priority!: TaskPriority;

  @Prop({
    type: Number,
    min: 0,
    max: 100,
    required: true,
  })
  progress!: number;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: User.name,
    required: true,
    immutable: true,
  })
  createdBy!: Types.ObjectId;

  @Prop({
    type: [
      {
        type: SchemaTypes.ObjectId,
        ref: User.name,
      },
    ],
    required: true,
    validate: (ids: Types.ObjectId[]) =>
      ids.length > 0 && new Set(ids.map(String)).size === ids.length,
  })
  participants!: Types.ObjectId[];

  @Prop({ type: Date, required: true, transform: formatDateOnly })
  startDate!: Date;

  @Prop({ type: Date, required: true, transform: formatDateOnly })
  endDate!: Date;
}

export const TaskSchema = SchemaFactory.createForClass(Task);
