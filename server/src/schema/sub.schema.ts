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
  planeIds: string[];

  @Prop()
  proxyIds: string[];

  @Prop()
  withCorp: boolean;

  @Prop()
  groupIds?: string[];

  @Prop()
  proxyTags?: string[];

  @Prop()
  pathname: string;
  @Prop({ default: false })
  overWriteSpeed: boolean;
  @Prop({ default: 0 })
  upload?: number;
  @Prop({ default: 0 })
  download?: number;
  @Prop({ default: 0 })
  delay?: number;

  @Prop()
  templateId: string;
  @Prop({ default: false })
  hide: boolean;
  @Prop({ default: [] })
  excludeTags: string[];
}

export const SubSchema = SchemaFactory.createForClass(Sub);
