import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Plane } from 'src/schema/plane.schema';
import { GroupProvider } from './group.provider';

@Injectable()
export class PlaneProvider {
  constructor(
    @InjectModel(Plane.name) private nodeModel: Model<Plane>,
    private readonly groupProvider: GroupProvider,
  ) {}
  getGroupName(name: string) {
    return `✈️${name}`;
  }
  async create(createDto: Plane): Promise<Plane> {
    const createdCat = new this.nodeModel(createDto);
    const result = await createdCat.save();
    const id = result._id.toString();
    // 创建一个默认分组
    await this.groupProvider.create({
      name: this.getGroupName(createDto.name) + '⚙️',
      type: 'select',
      use: [id],
    });
    await this.groupProvider.create({
      name: this.getGroupName(createDto.name) + '♻️',
      type: 'url-test',
      use: [id],
    });
    return result;
  }

  async findAll(): Promise<Plane[]> {
    return this.nodeModel.find().exec();
  }

  async deleteById(id: string) {
    const toDelete = await this.nodeModel.findOne({ _id: id });
    await this.groupProvider.deleteByName(this.getGroupName(toDelete.name));
    await this.groupProvider.cleanUseByIds([id]);
    return this.nodeModel.deleteOne({ _id: id }).exec();
  }

  async deleteByName(name: string) {
    return this.nodeModel.deleteOne({ name }).exec();
  }
  async updateByName(name: string, dto: Plane) {
    return this.nodeModel.updateOne({ name }, dto).exec();
  }
  async getByName(name: string) {
    return this.nodeModel.findOne({ name }).exec();
  }

  async updateOneById(id: string, dto: Plane) {
    return this.nodeModel.updateOne({ _id: id }, dto).exec();
  }
}
