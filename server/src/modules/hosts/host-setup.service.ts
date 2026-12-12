import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { execFile } from 'child_process';
import { randomUUID } from 'crypto';
import * as yaml from 'js-yaml';
import { Host, type HostDocument, type HostSetupConfig } from './host.schema';
import { Node, type NodeDocument } from 'src/schema/node.schema';
import { Sub, type SubDocument } from 'src/schema/sub.schema';
import { getAppConfig } from 'src/common/config.util';
import {
  encryptSecret,
  makeRandomString,
  sha256Hex,
  signToken,
  verifyToken,
} from 'src/common/crypto.util';

const SETUP_TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const PINNED_SINGBOX_VERSION = '1.14.0';

export interface SetupCommandResult {
  token: string;
  expiresAt: string;
  scriptUrl: string;
  oneLiner: string;
  scriptPreview: string;
}

@Injectable()
export class HostSetupService {
  constructor(
    @InjectModel(Host.name) private readonly hostModel: Model<HostDocument>,
    @InjectModel(Node.name) private readonly nodeModel: Model<NodeDocument>,
    @InjectModel(Sub.name) private readonly subModel: Model<SubDocument>,
  ) {}

  private defaultSetupConfig(host: Host): HostSetupConfig {
    return {
      protocol: host.setupConfig?.protocol || 'vless-reality',
      listenPort: host.setupConfig?.listenPort || 23973,
      decoyDomain: host.setupConfig?.decoyDomain || 'www.microsoft.com',
      sni: host.setupConfig?.sni || host.setupConfig?.decoyDomain || 'www.microsoft.com',
      publicKey: host.setupConfig?.publicKey || '',
      shortId: host.setupConfig?.shortId || '',
      clashApiPort: host.setupConfig?.clashApiPort || 9090,
      clashApiBind: host.setupConfig?.clashApiBind || '127.0.0.1',
      v2rayApiPort: host.setupConfig?.v2rayApiPort || 10085,
      blockPrivateIp: host.setupConfig?.blockPrivateIp ?? true,
      enableBbr: host.setupConfig?.enableBbr ?? true,
    };
  }

  /**
   * Collects active per-user UUIDs from subscriptions that are enabled, non-expired,
   * and within traffic quota. Always includes a default fallback UUID if none exist.
   */
  async collectActiveUsers(): Promise<Array<{ name: string; uuid: string }>> {
    const now = Date.now();
    const subs = await this.subModel.find({ hide: { $ne: true }, enabled: { $ne: false } }).exec();
    const users: Array<{ name: string; uuid: string }> = [];
    for (const s of subs) {
      if (!s.userUuid) continue;
      if (s.expireAt && new Date(s.expireAt).getTime() < now) continue;
      const used = (s.trafficUsedUpload || 0) + (s.trafficUsedDownload || 0);
      if (s.trafficLimitBytes && s.trafficLimitBytes > 0 && used >= s.trafficLimitBytes) {
        continue;
      }
      users.push({ name: String(s._id), uuid: s.userUuid });
    }
    return users;
  }

  async generateSetupPackage(hostId: string, panelBaseUrl?: string): Promise<SetupCommandResult> {
    const host = await this.hostModel.findById(hostId).exec();
    if (!host) throw new Error('Host not found');

    const cfg = getAppConfig();
    const base = (panelBaseUrl || cfg.publicUrl || 'http://127.0.0.1:3020').replace(/\/+$/, '');
    const agentToken = makeRandomString(40);
    const agentTokenHash = sha256Hex(agentToken);
    await this.hostModel.updateOne({ _id: host._id }, { $set: { agentTokenHash } }).exec();

    const exp = Date.now() + SETUP_TOKEN_TTL_MS;
    const token = signToken(
      {
        sub: String(host._id),
        purpose: 'setup',
        exp,
        meta: { agentToken, base },
      },
      cfg.jwtSecret,
    );

    const scriptUrl = `${base}/api/hosts/setup-script/${token}`;
    const scriptPreview = await this.renderSetupScript(host, base, token, agentToken);

    return {
      token,
      expiresAt: new Date(exp).toISOString(),
      scriptUrl,
      oneLiner: `curl -fsSL "${scriptUrl}" | sudo bash`,
      scriptPreview,
    };
  }

  async getScriptByToken(token: string): Promise<string | null> {
    const payload = verifyToken(token, getAppConfig().jwtSecret, 'setup');
    if (!payload) return null;
    const host = await this.hostModel.findById(payload.sub).exec();
    if (!host) return null;
    const base = payload.meta?.base || getAppConfig().publicUrl || 'http://127.0.0.1:3020';
    const agentToken = payload.meta?.agentToken || '';
    return this.renderSetupScript(host, base, token, agentToken);
  }

  private async renderSetupScript(
    host: Host,
    panelBaseUrl: string,
    setupToken: string,
    agentToken: string,
  ): Promise<string> {
    const sc = this.defaultSetupConfig(host);
    const activeUsers = await this.collectActiveUsers();
    const defaultUuid = randomUUID();
    const clashSecret = makeRandomString(24);
    const usersJson = JSON.stringify(
      activeUsers.length > 0
        ? activeUsers.map((u) => ({
            name: u.name,
            uuid: u.uuid,
            flow: 'xtls-rprx-vision',
          }))
        : [{ name: 'default', uuid: defaultUuid, flow: 'xtls-rprx-vision' }],
    );

    const privateBlockRule = sc.blockPrivateIp
      ? `{ "ip_is_private": true, "action": "reject" },`
      : '';

    return `#!/usr/bin/env bash
# Proxy Manager v2 — Idempotent Host Setup Script
# Host: ${host.name} (${host.address}) | Engine: sing-box ${PINNED_SINGBOX_VERSION}
# Generated at: ${new Date().toISOString()}
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "ERR: Please run as root (sudo bash)" >&2
  exit 1
fi

ARCH_RAW="$(uname -m)"
case "$ARCH_RAW" in
  x86_64|amd64) ARCH="amd64" ;;
  aarch64|arm64) ARCH="arm64" ;;
  *) echo "ERR: Unsupported arch: $ARCH_RAW" >&2; exit 1 ;;
esac

echo "[1/6] Configuring kernel BBR & network sysctl..."
${
  sc.enableBbr
    ? `cat >/etc/sysctl.d/99-proxy-manager-bbr.conf <<'SYSCTL'
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr
net.ipv4.ip_forward = 1
SYSCTL
sysctl --system >/dev/null 2>&1 || true`
    : 'echo "BBR tuning skipped by host config"'
}

echo "[2/6] Installing pinned sing-box v${PINNED_SINGBOX_VERSION} ($ARCH)..."
SB_VER="${PINNED_SINGBOX_VERSION}"
if ! command -v sing-box >/dev/null 2>&1 || ! sing-box version 2>/dev/null | grep -q "$SB_VER"; then
  TMPD="$(mktemp -d)"
  trap 'rm -rf "$TMPD"' EXIT
  TARBALL="sing-box-\${SB_VER}-linux-\${ARCH}.tar.gz"
  curl -fsSL -o "\${TMPD}/\${TARBALL}" \\
    "https://github.com/SagerNet/sing-box/releases/download/v\${SB_VER}/\${TARBALL}"
  tar -xzf "\${TMPD}/\${TARBALL}" -C "$TMPD"
  install -m 0755 "\${TMPD}/sing-box-\${SB_VER}-linux-\${ARCH}/sing-box" /usr/local/bin/sing-box
fi
sing-box version | head -n 1

echo "[3/6] Generating Reality X25519 keypair & shortId..."
mkdir -p /etc/sing-box /var/lib/sing-box
if [[ -f /etc/sing-box/reality.env ]]; then
  source /etc/sing-box/reality.env
else
  KP="$(sing-box generate reality-keypair)"
  PRIVATE_KEY="$(echo "$KP" | awk '/PrivateKey:/ {print $2}')"
  PUBLIC_KEY="$(echo "$KP" | awk '/PublicKey:/ {print $2}')"
  SHORT_ID="$(sing-box generate rand --hex 4)"
  cat >/etc/sing-box/reality.env <<RENV
PRIVATE_KEY=\${PRIVATE_KEY}
PUBLIC_KEY=\${PUBLIC_KEY}
SHORT_ID=\${SHORT_ID}
RENV
  chmod 600 /etc/sing-box/reality.env
fi

CLASH_SECRET="${clashSecret}"
if [[ -f /etc/sing-box/controller.secret ]]; then
  CLASH_SECRET="$(cat /etc/sing-box/controller.secret)"
else
  printf '%s' "$CLASH_SECRET" >/etc/sing-box/controller.secret
  chmod 600 /etc/sing-box/controller.secret
fi

echo "[4/6] Rendering /etc/sing-box/config.json..."
if [[ -f /etc/sing-box/config.json ]]; then
  cp -a /etc/sing-box/config.json "/etc/sing-box/config.json.bak-$(date +%Y%m%d%H%M%S)"
fi

cat >/etc/sing-box/config.json <<JSON
{
  "log": { "level": "warn", "timestamp": true },
  "inbounds": [
    {
      "type": "vless",
      "tag": "vless-reality-in",
      "listen": "::",
      "listen_port": ${sc.listenPort},
      "users": ${usersJson},
      "tls": {
        "enabled": true,
        "server_name": "${sc.sni}",
        "reality": {
          "enabled": true,
          "handshake": { "server": "${sc.decoyDomain}", "server_port": 443 },
          "private_key": "\${PRIVATE_KEY}",
          "short_id": ["\${SHORT_ID}"]
        }
      }
    }
  ],
  "outbounds": [
    { "type": "direct", "tag": "direct" }
  ],
  "route": {
    "rules": [
      ${privateBlockRule}
      { "protocol": "bittorrent", "action": "reject" }
    ],
    "final": "direct"
  },
  "experimental": {
    "clash_api": {
      "external_controller": "${sc.clashApiBind}:${sc.clashApiPort}",
      "secret": "\${CLASH_SECRET}"
    },
    "v2ray_api": {
      "listen": "127.0.0.1:${sc.v2rayApiPort}",
      "stats": {
        "enabled": true,
        "inbounds": ["vless-reality-in"],
        "users": ${JSON.stringify(activeUsers.length > 0 ? activeUsers.map((u) => u.name) : ['default'])}
      }
    }
  }
}
JSON
chmod 600 /etc/sing-box/config.json
sing-box check -c /etc/sing-box/config.json

echo "[5/6] Installing systemd service & telemetry heartbeat..."
cat >/etc/systemd/system/sing-box.service <<'UNIT'
[Unit]
Description=sing-box proxy service (managed by Proxy Manager)
After=network-online.target nss-lookup.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sing-box run -c /etc/sing-box/config.json
Restart=on-failure
RestartSec=3s
LimitNOFILE=1048576

[Install]
WantedBy=multi-user.target
UNIT

cat >/usr/local/bin/proxy-manager-heartbeat.sh <<'HB'
#!/usr/bin/env bash
set -euo pipefail
PANEL_URL="${panelBaseUrl}"
AGENT_TOKEN="${agentToken}"
CLASH_API="http://${sc.clashApiBind}:${sc.clashApiPort}"
CLASH_SECRET="$(cat /etc/sing-box/controller.secret 2>/dev/null || true)"

UPTIME_SEC="$(awk '{print int($1)}' /proc/uptime 2>/dev/null || echo 0)"
LOAD1="$(awk '{print $1}' /proc/loadavg 2>/dev/null || echo 0)"
MEM_TOTAL="$(awk '/MemTotal:/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)"
MEM_AVAIL="$(awk '/MemAvailable:/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)"
MEM_USED="$((MEM_TOTAL - MEM_AVAIL))"
DISK_PCT="$(df -P / | awk 'NR==2 {gsub("%",""); print $5}' 2>/dev/null || echo 0)"
SB_VER="$(sing-box version 2>/dev/null | head -n1 | awk '{print $3}' || echo unknown)"

CONNS_JSON="$(curl -fsS --max-time 3 -H "Authorization: Bearer \${CLASH_SECRET}" "\${CLASH_API}/connections" 2>/dev/null || echo '{}')"
UP_BYTES="$(echo "$CONNS_JSON" | sed -n 's/.*"uploadTotal":\\([0-9]*\\).*/\\1/p' | head -n1)"
DOWN_BYTES="$(echo "$CONNS_JSON" | sed -n 's/.*"downloadTotal":\\([0-9]*\\).*/\\1/p' | head -n1)"
UP_BYTES="\${UP_BYTES:-0}"
DOWN_BYTES="\${DOWN_BYTES:-0}"

PAYLOAD="{\\"engineVersion\\":\\"sing-box \${SB_VER}\\",\\"uptimeSec\\":\${UPTIME_SEC},\\"load1\\":\${LOAD1},\\"memUsedMb\\":\${MEM_USED},\\"memTotalMb\\":\${MEM_TOTAL},\\"diskPercent\\":\${DISK_PCT},\\"totalUploadBytes\\":\${UP_BYTES},\\"totalDownloadBytes\\":\${DOWN_BYTES}}"

curl -fsS --max-time 5 -X POST "\${PANEL_URL}/api/telemetry/report" \\
  -H "Authorization: Bearer \${AGENT_TOKEN}" \\
  -H "Content-Type: application/json" \\
  -d "$PAYLOAD" >/dev/null || true

# Optional per-user UUID sync (enforces user disable / over-quota on VPS when jq is installed)
if command -v jq >/dev/null 2>&1; then
  SYNC_JSON="$(curl -fsS --max-time 5 -H "Authorization: Bearer \${AGENT_TOKEN}" "\${PANEL_URL}/api/hosts/agent/users" 2>/dev/null || true)"
  NEW_HASH="$(echo "$SYNC_JSON" | jq -r '.data.hash // empty' 2>/dev/null || true)"
  USER_CNT="$(echo "$SYNC_JSON" | jq -r '.data.users | length // 0' 2>/dev/null || echo 0)"
  OLD_HASH="$(cat /var/lib/sing-box/users.hash 2>/dev/null || true)"
  if [[ -n "$NEW_HASH" && "$NEW_HASH" != "$OLD_HASH" && "$USER_CNT" -gt 0 ]]; then
    echo "$SYNC_JSON" | jq '.data.users' >/tmp/pm-users.json
    jq --slurpfile u /tmp/pm-users.json '.inbounds[0].users = $u[0]' /etc/sing-box/config.json >/tmp/pm-config.json
    if sing-box check -c /tmp/pm-config.json >/dev/null 2>&1; then
      mv /tmp/pm-config.json /etc/sing-box/config.json
      chmod 600 /etc/sing-box/config.json
      printf '%s' "$NEW_HASH" >/var/lib/sing-box/users.hash
      systemctl reload-or-restart sing-box.service || true
    fi
    rm -f /tmp/pm-users.json /tmp/pm-config.json
  fi
fi
HB
chmod 700 /usr/local/bin/proxy-manager-heartbeat.sh

cat >/etc/systemd/system/proxy-manager-heartbeat.service <<'HBSVC'
[Unit]
Description=Proxy Manager Host Telemetry Heartbeat
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/bin/proxy-manager-heartbeat.sh
HBSVC

cat >/etc/systemd/system/proxy-manager-heartbeat.timer <<'HBTMR'
[Unit]
Description=Run Proxy Manager Heartbeat every 60s

[Timer]
OnBootSec=15s
OnUnitActiveSec=60s

[Install]
WantedBy=timers.target
HBTMR

systemctl daemon-reload
systemctl enable --now sing-box.service proxy-manager-heartbeat.timer
systemctl restart sing-box.service

echo "[6/6] Registering Reality credentials back to Proxy Manager..."
CB_BODY="{\\"publicKey\\":\\"\${PUBLIC_KEY}\\",\\"shortId\\":\\"\${SHORT_ID}\\",\\"uuid\\":\\"${activeUsers[0]?.uuid || defaultUuid}\\",\\"controllerSecret\\":\\"\${CLASH_SECRET}\\",\\"controllerUrl\\":\\"http://${sc.clashApiBind === '127.0.0.1' ? host.address : sc.clashApiBind}:${sc.clashApiPort}\\"}"
curl -fsS --max-time 10 -X POST "${panelBaseUrl}/api/hosts/setup-callback/${setupToken}" \\
  -H "Content-Type: application/json" \\
  -d "$CB_BODY" && echo "" || echo "WARN: Callback failed (check panel reachability)"

echo "DONE: sing-box VLESS-Reality is live on :${sc.listenPort} (PublicKey=\${PUBLIC_KEY}, ShortId=\${SHORT_ID})"
`;
  }

  async handleSetupCallback(
    token: string,
    body: {
      publicKey?: string;
      shortId?: string;
      uuid?: string;
      controllerSecret?: string;
      controllerUrl?: string;
    },
  ) {
    const payload = verifyToken(token, getAppConfig().jwtSecret, 'setup');
    if (!payload) {
      throw new Error('Invalid or expired setup token');
    }
    const host = await this.hostModel.findById(payload.sub).exec();
    if (!host) throw new Error('Host not found');

    const sc = this.defaultSetupConfig(host);
    const updatedSetup: HostSetupConfig = {
      ...sc,
      publicKey: body.publicKey || sc.publicKey,
      shortId: body.shortId || sc.shortId,
    };

    const updateFields: Record<string, unknown> = {
      setupConfig: updatedSetup,
    };
    if (body.controllerSecret) {
      updateFields.controllerSecretEnc = encryptSecret(
        body.controllerSecret,
        getAppConfig().encryptionKey,
      );
    }
    if (body.controllerUrl && !host.controllerUrl) {
      updateFields.controllerUrl = body.controllerUrl;
    }

    await this.hostModel.updateOne({ _id: host._id }, { $set: updateFields }).exec();

    // Auto-create or update matching Clash/mihomo VLESS Reality node
    const nodeName = `${host.name}-vless-reality`;
    if (body.publicKey && body.uuid) {
      const clashObj = {
        name: nodeName,
        type: 'vless',
        server: host.address,
        port: sc.listenPort,
        uuid: body.uuid,
        network: 'tcp',
        tls: true,
        udp: true,
        flow: 'xtls-rprx-vision',
        'packet-encoding': 'xudp',
        servername: sc.sni,
        'reality-opts': {
          'public-key': body.publicKey,
          'short-id': body.shortId || '',
        },
        'client-fingerprint': 'chrome',
      };
      const clashRule = yaml.dump(clashObj);
      const existing = await this.nodeModel
        .findOne({ name: nodeName, deleted: { $ne: true } })
        .exec();
      if (existing) {
        await this.nodeModel
          .updateOne({ _id: existing._id }, { $set: { clashRule, enabled: true } })
          .exec();
      } else {
        await this.nodeModel.create({
          name: nodeName,
          type: 'vless',
          clashRule,
          tags: host.tags?.length ? host.tags : [host.region || 'auto-setup'],
          enabled: true,
          deleted: false,
          note: `Auto-provisioned from host ${host.name}`,
        });
      }
    }

    return { host: host.name, nodeName, registered: true };
  }

  /**
   * Optional direct SSH runner using the host's configured SSH endpoint and the
   * runtime environment's SSH key (only triggered explicitly by admin).
   */
  async runSshSetup(
    hostId: string,
    panelBaseUrl?: string,
  ): Promise<{ ok: boolean; stdout: string; stderr: string }> {
    const host = await this.hostModel.findById(hostId).exec();
    if (!host) throw new Error('Host not found');
    const pkg = await this.generateSetupPackage(hostId, panelBaseUrl);
    const target = `${host.sshUser || 'root'}@${host.address}`;
    const port = String(host.sshPort || 22);

    return new Promise((resolve) => {
      const child = execFile(
        'ssh',
        [
          '-o',
          'BatchMode=yes',
          '-o',
          'ConnectTimeout=10',
          '-o',
          'StrictHostKeyChecking=accept-new',
          '-p',
          port,
          target,
          'sudo bash -s',
        ],
        { timeout: 120_000, maxBuffer: 4 * 1024 * 1024 },
        (error, stdout, stderr) => {
          resolve({
            ok: !error,
            stdout: stdout || '',
            stderr: stderr || (error ? error.message : ''),
          });
        },
      );
      child.stdin?.write(pkg.scriptPreview);
      child.stdin?.end();
    });
  }
}
