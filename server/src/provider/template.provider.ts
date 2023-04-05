import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Template } from 'src/schema/template.schema';
import { loadTemplate } from 'src/util/generate';
import { dump } from "js-yaml"

@Injectable()
export class TemplateProvider {
  constructor(@InjectModel(Template.name) private nodeModel: Model<Template>) { this.init() }
  async init() {
    const defaultTemplate = await this.getDefaultTemplate();
    if (!defaultTemplate) {
      const objTemplate = loadTemplate();
      const yamlString = dump(objTemplate);
      await this.createDefaultTemplate({ content: yamlString })
    }
  }
  async create(createDto: Template): Promise<Template> {
    const createdCat = new this.nodeModel(createDto);
    return createdCat.save();
  }

  async findAll(): Promise<Template[]> {
    return this.nodeModel.find().exec();
  }

  async deleteById(id: string) {
    return this.nodeModel.deleteOne({ _id: id }).exec();
  }

  async updateOneById(id: string, dto: Template) {
    return this.nodeModel.updateOne({ _id: id }, dto).exec();
  }

  async getDefaultTemplate() {
    return this.nodeModel.findOne({ name: "default" })
  }
  async createDefaultTemplate(dto: Partial<Template>) {
    return (await this.nodeModel.create({ ...dto, name: "default" })).save()
  }

}
