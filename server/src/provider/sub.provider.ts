import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Sub } from 'src/schema/sub.schema';
import { CreateCustomSubDto, SubQuery } from 'src/util/generate';
import { makeRandomString } from 'src/util/random';
@Injectable()
export class SubProvider {
  constructor(@InjectModel(Sub.name) private nodeModel: Model<Sub>) {}

  async create(createDto: Sub): Promise<Sub> {
    const createdCat = new this.nodeModel(createDto);
    return createdCat.save();
  }

  async createCustomSub(createDto: CreateCustomSubDto): Promise<Sub> {
    const pathname = makeRandomString(64);
    const createdCat = new this.nodeModel({
      ...createDto,
      subType: 'custom',
      pathname,
    });
    return createdCat.save();
  }

  async getAllCustomSub(): Promise<Sub[]> {
    return this.nodeModel.find({ subType: 'custom' }).exec();
  }

  async findAll(): Promise<Sub[]> {
    return this.nodeModel.find().exec();
  }

  async deleteById(id: string) {
    return this.nodeModel.deleteOne({ _id: id }).exec();
  }

  async updateOneById(id: string, dto: Partial<Sub>) {
    return this.nodeModel.updateOne({ _id: id }, dto).exec();
  }

  async getSubByPath(path: string) {
    return await this.nodeModel.findOne({ pathname: path }).exec();
  }

  async getSub(subConfig: SubQuery) {
    const item = await this.nodeModel.findOne(subConfig).exec();
    if (item) {
      return item;
    } else {
      const pathname = makeRandomString(64);
      return await this.create({
        ...subConfig,
        pathname,
        overWriteSpeed: false,
        planeIds: [],
      });
    }
  }
}
