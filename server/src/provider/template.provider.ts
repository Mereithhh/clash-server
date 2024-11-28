import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Template } from 'src/schema/template.schema';
import { loadHomeTemplate, loadTemplate } from 'src/util/generate';
import { dump } from 'js-yaml';

@Injectable()
export class TemplateProvider {
  constructor(@InjectModel(Template.name) private nodeModel: Model<Template>) {
    this.init();
  }
  async init() {
    const defaultTemplate = await this.getDefaultTemplate();
    if (!defaultTemplate) {
      const objTemplate = loadTemplate();
      const yamlString = dump(objTemplate);
      await this.createDefaultTemplate({
        content: yamlString,
        name: 'default',
        type: 'clash',
        desc: '默认模板，包含一切',
      });
    }
    const stashTemplate = await this.getTemplateByName('stash');
    if (!stashTemplate) {
      const yamlString = '';
      await this.createTemplateByName('stash', {
        content: yamlString,
        name: 'stash',
        type: 'stash',
        desc: 'stash 专用模板',
      });
    }
    const customTemplate = await this.getTemplateByName('custom');
    if (!customTemplate) {
      const yamlString = '';
      await this.createTemplateByName('custom', {
        content: yamlString,
        name: 'custom',
        type: 'clash',
        desc: '自定义节点模板',
      });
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
    return this.nodeModel.findOne({ name: 'default' });
  }
  async createDefaultTemplate(dto: Partial<Template>) {
    return (await this.nodeModel.create({ ...dto, name: 'default' })).save();
  }
  async createTemplate(dto: Partial<Template>) {
    return (await this.nodeModel.create({ ...dto })).save();
  }
  async getTemplateByName(name: string) {
    return this.nodeModel.findOne({ name });
  }
  async getTemplateById(id: string) {
    return this.nodeModel.findOne({_id: id})
  }
  async createTemplateByName(name: string, dto: Partial<Template>) {
    return (await this.nodeModel.create({ ...dto, name })).save();
  }
}
