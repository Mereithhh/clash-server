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
@Module({
  imports: [
    MongooseModule.forRoot(loadMongoURL()),
    MongooseModule.forFeature([{ name: Node.name, schema: NodeSchema }]),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'admin'),
    })
  ],
  controllers: [AppController, AuthController, NodeController],
  providers: [AppService, NodeProvider, AuthGuard],
})
export class AppModule { }
