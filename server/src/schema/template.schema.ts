import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TemplateDocument = HydratedDocument<Template>;

@Schema()
export class Template {
  @Prop()
  name: string;

  @Prop()
  content: string;

  @Prop()
  type: 'clash' | 'stash';

  @Prop()
  desc: string;
}

export const TemplateSchema = SchemaFactory.createForClass(Template);
