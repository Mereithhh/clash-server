import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/guard/auth.guard';
import { TemplateProvider } from 'src/provider/template.provider';

@UseGuards(AuthGuard)
@Controller('/api/template')
export class TemplateController {
  constructor(private readonly templateProvider: TemplateProvider) {}

  @Get()
  async getDefault() {
    return {
      data: await this.templateProvider.getDefaultTemplate(),
      status: 'success',
    };
  }

  @Get('all')
  async getAll() {
    return {
      data: await this.templateProvider.findAll(),
      status: 'success',
    };
  }

  @Get(':name')
  async getByName(@Param('name') name: string) {
    return {
      data: await this.templateProvider.getTemplateByName(name),
      status: 'success',
    };
  }

  @Post()
  async create(@Body() body: any) {
    return {
      data: await this.templateProvider.createTemplate(body),
      status: 'success',
    };
  }

  @Put(':id')
  async update(@Param('id') id: any, @Body() body: any) {
    return {
      data: await this.templateProvider.updateOneById(id, body),
      status: 'success',
    };
  }

  @Delete(':id')
  async delete(@Param('id') id: any) {
    return {
      data: await this.templateProvider.deleteById(id),
      status: 'success',
    }
  }
}
