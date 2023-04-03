import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Group } from 'src/schema/group.schema';
@Injectable()
export class GroupProvider {
  constructor(@InjectModel(Group.name) private nodeModel: Model<Group>) { }

  async create(createDto: Group): Promise<Group> {
    const createdCat = new this.nodeModel(createDto);
    return createdCat.save();
  }

  async findAll(): Promise<Group[]> {
    return this.nodeModel.find().exec();
  }

  async deleteById(id: string) {
    return this.nodeModel.deleteOne({ _id: id }).exec();
  }

  async updateOneById(id: string, dto: Group) {
    return this.nodeModel.updateOne({ _id: id }, dto).exec();
  }
}
