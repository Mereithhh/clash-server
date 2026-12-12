import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PlaneDocument = HydratedDocument<Plane>;

@Schema()
export class Plane {
  @Prop()
  name: string;

  @Prop()
  link: string;

  @Prop()
  interval: number;
}

export const PlaneSchema = SchemaFactory.createForClass(Plane);
