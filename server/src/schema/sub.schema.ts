
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { SubType } from 'src/util/generate';

export type SubDocument = HydratedDocument<Sub>;

@Schema()
export class Sub {

@Prop()
name?: string;

  @Prop()
  subType: SubType;

  @Prop()
  proxyIds: string[];

  @Prop()
  withCorp: boolean;

  @Prop()
  groupIds?: string[];

  @Prop()
  pathname: string;
}

export const SubSchema = SchemaFactory.createForClass(Sub);