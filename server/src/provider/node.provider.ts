import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Node } from 'src/schema/node.schema';
import { GroupProvider } from './group.provider';
@Injectable()
export class NodeProvider {
  constructor(@InjectModel(Node.name) private nodeModel: Model<Node>, private readonly groupProvider: GroupProvider) {
  }

  async create(createDto: Node): Promise<Node> {
    const createdCat = new this.nodeModel(createDto);
    return createdCat.save();
  }

  async findAll(): Promise<Node[]> {
    return this.nodeModel.find().exec();
  }

  async findAllTags(): Promise<string[]> {
    const nodes = await this.nodeModel.find().exec();
    const tags = nodes.map(node => node.tags).flat();
    return [...new Set(tags)];
  }

  async deleteById(id: string) {
    await this.groupProvider.cleanProxiesByIds([id]);
    return this.nodeModel.deleteOne({ _id: id }).exec();
  }

  async updateOneById(id: string, dto: Node) {
    return this.nodeModel.updateOne({ _id: id }, dto).exec();
  }
}
