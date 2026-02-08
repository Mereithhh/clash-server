import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ServeStaticModule } from '@nestjs/serve-static';
import { MongooseModule } from '@nestjs/mongoose';
import { join } from 'path';
import { loadMongoURL } from './util/loadConfig';
import { Node, NodeSchema } from './schema/node.schema';
import { NodeProvider } from './provider/node.provider';
import { AuthController } from './controller/auth.controller';
import { NodeController } from './controller/node.controller';
import { AuthGuard } from './guard/auth.guard';
import { Group, GroupSchema } from './schema/group.schema';
import { GroupProvider } from './provider/group.provider';
import { Sub, SubSchema } from './schema/sub.schema';
import { SubProvider } from './provider/sub.provider';
import { SubController } from './controller/sub.controller';
import { GroupController } from './controller/group.controller';
import { Rule, RuleSchema } from './schema/rule.schema';
import { RuleProvider } from './provider/rule.provider';
import { RuleController } from './controller/rule.controller';
import { Template, TemplateSchema } from './schema/template.schema';
import { TemplateController } from './controller/template.controller';
import { TemplateProvider } from './provider/template.provider';
import { Config, ConfigSchema } from './schema/config.schema';
import { ConfigController } from './controller/config.controller';
import { ConfigProvider } from './provider/config.provider';
import { Plane, PlaneSchema } from './schema/plane.schema';
import { PlaneController } from './controller/plane.controller';
import { PlaneProvider } from './provider/plane.provider';
import { SubGenerationService } from './service/sub-generation.service';
import { ValidateService } from './service/validate.service';
import { SingboxConvertService } from './service/singbox-convert.service';
@Module({
  imports: [
    MongooseModule.forRoot(loadMongoURL()),
    MongooseModule.forFeature([{ name: Node.name, schema: NodeSchema }]),
    MongooseModule.forFeature([{ name: Group.name, schema: GroupSchema }]),
    MongooseModule.forFeature([{ name: Sub.name, schema: SubSchema }]),
    MongooseModule.forFeature([{ name: Rule.name, schema: RuleSchema }]),
    MongooseModule.forFeature([
      { name: Template.name, schema: TemplateSchema },
    ]),
    MongooseModule.forFeature([{ name: Config.name, schema: ConfigSchema }]),
    MongooseModule.forFeature([{ name: Plane.name, schema: PlaneSchema }]),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'admin'),
    }),
  ],
  controllers: [
    AppController,
    AuthController,
    NodeController,
    SubController,
    GroupController,
    RuleController,
    TemplateController,
    ConfigController,
    PlaneController,
  ],
  providers: [
    AppService,
    NodeProvider,
    AuthGuard,
    GroupProvider,
    SubProvider,
    RuleProvider,
    TemplateProvider,
    ConfigProvider,
    PlaneProvider,
    SubGenerationService,
    ValidateService,
    SingboxConvertService,
  ],
})
export class AppModule {}
