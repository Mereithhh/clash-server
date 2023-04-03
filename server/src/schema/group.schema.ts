
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { GroupType } from 'src/util/generate';

export type GroupDocument = HydratedDocument<Group>;

@Schema()
export class Group {
  @Prop()
  name: string;

  @Prop()
  type: GroupType;

  @Prop()
  proxies: string[];
}

export const GroupSchema = SchemaFactory.createForClass(Group);