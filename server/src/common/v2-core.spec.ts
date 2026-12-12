import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  makeRandomString,
  redactMongoUrl,
  signToken,
  verifyPassword,
  verifyToken,
} from './crypto.util';
import { composeLayeredTemplate } from './layer-composer';
import { simulateRoute } from './route-matcher';
import { generateClashConfig } from './clash-generator';
import * as yaml from 'js-yaml';

describe('crypto.util', () => {
  it('signs and verifies HMAC tokens with purpose check', () => {
    const secret = 'test-secret-key';
    const token = signToken(
      { sub: 'admin', purpose: 'auth', exp: Date.now() + 60_000 },
      secret,
    );
    const verified = verifyToken(token, secret, 'auth');
    expect(verified?.sub).toBe('admin');
    expect(verifyToken(token, secret, 'setup')).toBeNull();
    expect(verifyToken(token, 'wrong-secret', 'auth')).toBeNull();
  });

  it('encrypts and decrypts secrets round-trip via AES-256-GCM', () => {
    const key = 'encryption-key-material';
    const enc = encryptSecret('super-secret-controller-token', key);
    expect(enc.startsWith('v1:')).toBe(true);
    expect(enc).not.toContain('super-secret');
    expect(decryptSecret(enc, key)).toBe('super-secret-controller-token');
    expect(decryptSecret(enc, 'wrong-key')).toBe('');
  });

  it('hashes and verifies passwords with scrypt + salt', () => {
    const h1 = hashPassword('my-secret-pass');
    const h2 = hashPassword('my-secret-pass');
    expect(h1.startsWith('scrypt$')).toBe(true);
    expect(h1).not.toBe(h2);
    expect(verifyPassword('my-secret-pass', h1)).toBe(true);
    expect(verifyPassword('wrong-pass', h1)).toBe(false);
  });

  it('redacts MongoDB passwords from connection strings', () => {
    expect(
      redactMongoUrl('mongodb://user:p@ssw0rd@mongo.db:27017/clash-server'),
    ).toBe('mongodb://user:***@mongo.db:27017/clash-server');
    expect(makeRandomString(32)).toHaveLength(32);
  });
});

describe('layer-composer', () => {
  it('composes base + dns + prepend/append rules + target remaps + keeps MATCH last', () => {
    const result = composeLayeredTemplate({
      layers: [
        {
          name: 'base',
          kind: 'base',
          priority: 10,
          content: 'mixed-port: 7890\nmode: rule\n',
        },
        {
          name: 'dns',
          kind: 'dns',
          priority: 20,
          content: 'dns:\n  enable: true\n  nameserver:\n    - 1.1.1.1\n',
        },
        {
          name: 'ads',
          kind: 'rules',
          position: 'prepend',
          priority: 10,
          rules: ['GEOSITE,category-ads-all,REJECT'],
        },
        {
          name: 'core',
          kind: 'rules',
          position: 'append',
          priority: 50,
          rules: [
            'GEOSITE,category-ai-!cn,AI',
            'GEOSITE,cn,DIRECT',
            'MATCH,PROXY',
          ],
        },
      ],
      extraRulesPrepend: ['DOMAIN-SUFFIX,corp.example.com,CorpEgress'],
      extraRulesAppend: ['GEOIP,CN,DIRECT'],
      targetRemaps: { AI: 'EgressSG' },
    });

    const parsed = yaml.load(result.yamlString) as {
      'mixed-port': number;
      dns: { enable: boolean };
      rules: string[];
    };
    expect(parsed['mixed-port']).toBe(7890);
    expect(parsed.dns.enable).toBe(true);
    expect(parsed.rules[0]).toBe('DOMAIN-SUFFIX,corp.example.com,CorpEgress');
    expect(parsed.rules).toContain('GEOSITE,category-ai-!cn,EgressSG');
    expect(parsed.rules[parsed.rules.length - 1]).toBe('MATCH,PROXY');
    expect(result.warnings).toHaveLength(0);
  });
});

describe('route-matcher', () => {
  const sampleYaml = `
rules:
  - IP-CIDR,100.64.0.0/24,TailscaleEgressSG,no-resolve
  - DOMAIN-SUFFIX,corp.example.com,DevSGEgress
  - GEOSITE,category-ai-!cn,AI
  - GEOSITE,cn,DIRECT
  - DST-PORT,443,PROXY
  - MATCH,DIRECT
`;

  it('matches tailnet CIDR, domain suffix, geosite hints, and fallback', () => {
    expect(simulateRoute(sampleYaml, 'http://100.64.0.8:41889').target).toBe(
      'TailscaleEgressSG',
    );
    expect(simulateRoute(sampleYaml, 'https://app.corp.example.com/').target).toBe(
      'DevSGEgress',
    );
    expect(simulateRoute(sampleYaml, 'https://claude.ai/').target).toBe('AI');
    expect(simulateRoute(sampleYaml, 'https://www.baidu.com/').target).toBe(
      'DIRECT',
    );
    expect(simulateRoute(sampleYaml, 'https://unknown-site.io/').target).toBe(
      'PROXY',
    );
  });
});

describe('clash-generator', () => {
  it('injects per-user UUID into VLESS nodes while preserving existing structure', () => {
    const vlessNode = {
      name: 'sg-vless',
      clashRule: yaml.dump({
        name: 'sg-vless',
        type: 'vless',
        server: 'sg.example.com',
        port: 23973,
        uuid: 'original-shared-uuid',
        tls: true,
      }),
    };
    const out = generateClashConfig([vlessNode], {
      groups: [],
      rules: [],
      planes: [],
      templateString: 'mixed-port: 7890\nrules:\n  - MATCH,PROXY\n',
      userUuid: 'isolated-user-uuid-1234',
    });
    const parsed = yaml.load(out) as {
      proxies: Array<{ uuid: string }>;
      'proxy-groups': Array<{ name: string }>;
    };
    expect(parsed.proxies[0].uuid).toBe('isolated-user-uuid-1234');
    expect(parsed['proxy-groups'].map((g) => g.name)).toContain('PROXY');
  });
});
