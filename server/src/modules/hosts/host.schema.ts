import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type HostDocument = HydratedDocument<Host>;

export interface HostSetupConfig {
  protocol: 'vless-reality' | 'hysteria2' | 'shadowsocks';
  listenPort: number;
  decoyDomain: string;
  sni: string;
  publicKey?: string;
  shortId?: string;
  clashApiPort: number;
  clashApiBind: string;
  v2rayApiPort: number;
  blockPrivateIp: boolean;
  enableBbr: boolean;
}

export interface HostLiveStatus {
  online: boolean;
  checkedAt?: Date;
  engineVersion?: string;
  detectedEngine?: 'sing-box' | 'mihomo' | 'unknown';
  mode?: string;
  uptimeSec?: number;
  cpuPercent?: number;
  memUsedMb?: number;
  memTotalMb?: number;
  diskPercent?: number;
  load1?: number;
  activeConnections?: number;
  uploadRateBps?: number;
  downloadRateBps?: number;
  totalUploadBytes?: number;
  totalDownloadBytes?: number;
  proxyCount?: number;
  ruleCount?: number;
  error?: string;
}

@Schema({ timestamps: true, collection: 'hosts' })
export class Host {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ default: '' })
  region: string;

  @Prop({ required: true })
  address: string;

  @Prop({ default: 22 })
  sshPort: number;

  @Prop({ default: 'root' })
  sshUser: string;

  @Prop({
    enum: ['egress', 'relay', 'router', 'gateway'],
    default: 'egress',
  })
  role: 'egress' | 'relay' | 'router' | 'gateway';

  @Prop({ enum: ['sing-box', 'mihomo'], default: 'sing-box' })
  engine: 'sing-box' | 'mihomo';

  /** Direct Clash/mihomo or sing-box experimental.clash_api base URL, e.g. http://100.64.0.1:9090 */
  @Prop({ default: '' })
  controllerUrl: string;

  /** AES-256-GCM encrypted Bearer secret for controller API */
  @Prop({ default: '' })
  controllerSecretEnc: string;

  /** SHA-256 hash of host telemetry reporter bearer token */
  @Prop({ default: '' })
  agentTokenHash: string;

  @Prop({ type: Object })
  setupConfig?: HostSetupConfig;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ default: true })
  enabled: boolean;

  @Prop({ default: '' })
  note: string;

  @Prop({ type: Object })
  lastStatus?: HostLiveStatus;
}

export const HostSchema = SchemaFactory.createForClass(Host);
