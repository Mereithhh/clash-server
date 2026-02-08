package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"os"
	"strings"

	clashmodel "github.com/xmdhs/clash2singbox/model/clash"
	"github.com/xmdhs/clash2singbox/convert"
	"gopkg.in/yaml.v3"
)

// ClashConfig represents the Clash YAML configuration (superset of clash.Clash)
type ClashConfig struct {
	Proxies        []clashmodel.Proxies    `yaml:"proxies"`
	ProxyGroups    []ProxyGroup            `yaml:"proxy-groups"`
	ProxyProviders map[string]Provider     `yaml:"proxy-providers"`
	Rules          []string                `yaml:"rules"`
	RuleProviders  map[string]RuleProvider `yaml:"rule-providers"`
}

type ProxyGroup struct {
	Name      string   `yaml:"name"`
	Type      string   `yaml:"type"`
	Proxies   []string `yaml:"proxies"`
	URL       string   `yaml:"url"`
	Interval  int      `yaml:"interval"`
	Tolerance int      `yaml:"tolerance"`
	Use       []string `yaml:"use"`
	Filter    string   `yaml:"filter"`
	Strategy  string   `yaml:"strategy"`
}

type Provider struct {
	Type        string      `yaml:"type"`
	URL         string      `yaml:"url"`
	Interval    int         `yaml:"interval"`
	Path        string      `yaml:"path"`
	HealthCheck HealthCheck `yaml:"health-check"`
	Filter      string      `yaml:"filter"`
}

type HealthCheck struct {
	Enable   bool   `yaml:"enable"`
	URL      string `yaml:"url"`
	Interval int    `yaml:"interval"`
}

type RuleProvider struct {
	Type     string `yaml:"type"`
	Behavior string `yaml:"behavior"`
	URL      string `yaml:"url"`
	Path     string `yaml:"path"`
	Interval int    `yaml:"interval"`
}

// SingBoxConfig represents the sing-box JSON configuration
type SingBoxConfig struct {
	Log          SingBoxLog          `json:"log"`
	DNS          SingBoxDNS          `json:"dns"`
	Inbounds     []SingBoxInbound    `json:"inbounds"`
	Outbounds    []interface{}       `json:"outbounds"`
	Route        SingBoxRoute        `json:"route"`
	Experimental SingBoxExperimental `json:"experimental"`
}

type SingBoxLog struct {
	Level     string `json:"level"`
	Timestamp bool   `json:"timestamp"`
}

type SingBoxDNS struct {
	Servers []SingBoxDNSServer `json:"servers"`
	Rules   []SingBoxDNSRule   `json:"rules"`
}

type SingBoxDNSServer struct {
	Tag             string `json:"tag"`
	Address         string `json:"address"`
	AddressResolver string `json:"address_resolver,omitempty"`
	Detour          string `json:"detour,omitempty"`
}

type SingBoxDNSRule struct {
	Server        string   `json:"server,omitempty"`
	Outbound      string   `json:"outbound,omitempty"`
	ClashMode     string   `json:"clash_mode,omitempty"`
	Domain        []string `json:"domain,omitempty"`
	DomainSuffix  []string `json:"domain_suffix,omitempty"`
	DomainKeyword []string `json:"domain_keyword,omitempty"`
}

type SingBoxInbound struct {
	Type                     string `json:"type"`
	Tag                      string `json:"tag"`
	Listen                   string `json:"listen,omitempty"`
	ListenPort               int    `json:"listen_port,omitempty"`
	Sniff                    bool   `json:"sniff,omitempty"`
	SetSystemProxy           bool   `json:"set_system_proxy,omitempty"`
	AutoDetectInterface      bool   `json:"auto_detect_interface,omitempty"`
	Inet4Address             string `json:"inet4_address,omitempty"`
	Stack                    string `json:"stack,omitempty"`
	SniffOverrideDestination bool   `json:"sniff_override_destination,omitempty"`
}

type SingBoxRoute struct {
	Rules               []SingBoxRouteRule `json:"rules"`
	RuleSet             []SingBoxRuleSet   `json:"rule_set,omitempty"`
	Final               string             `json:"final"`
	AutoDetectInterface bool               `json:"auto_detect_interface"`
}

type SingBoxRouteRule struct {
	Protocol      []string `json:"protocol,omitempty"`
	Domain        []string `json:"domain,omitempty"`
	DomainSuffix  []string `json:"domain_suffix,omitempty"`
	DomainKeyword []string `json:"domain_keyword,omitempty"`
	IPCidr        []string `json:"ip_cidr,omitempty"`
	SourceIPCidr  []string `json:"source_ip_cidr,omitempty"`
	GeoIP         []string `json:"geoip,omitempty"`
	ProcessName   []string `json:"process_name,omitempty"`
	RuleSet       []string `json:"rule_set,omitempty"`
	Port          []int    `json:"port,omitempty"`
	ClashMode     string   `json:"clash_mode,omitempty"`
	Outbound      string   `json:"outbound"`
}

type SingBoxRuleSet struct {
	Tag            string `json:"tag"`
	Type           string `json:"type"`
	Format         string `json:"format"`
	URL            string `json:"url"`
	DownloadDetour string `json:"download_detour,omitempty"`
}

type SingBoxExperimental struct {
	ClashAPI *SingBoxClashAPI `json:"clash_api,omitempty"`
}

type SingBoxClashAPI struct {
	ExternalController string `json:"external_controller"`
}

func main() {
	file := flag.String("f", "", "clash yaml config file path")
	flag.Parse()

	if *file == "" {
		log.Fatal("Usage: clash2singbox -f <clash-config.yaml>")
	}

	data, err := os.ReadFile(*file)
	if err != nil {
		log.Fatalf("Failed to read file: %v", err)
	}

	var clashCfg ClashConfig
	if err := yaml.Unmarshal(data, &clashCfg); err != nil {
		log.Fatalf("Failed to parse YAML: %v", err)
	}

	singboxCfg := convertConfig(clashCfg)

	output, err := json.MarshalIndent(singboxCfg, "", "  ")
	if err != nil {
		log.Fatalf("Failed to marshal JSON: %v", err)
	}

	fmt.Println(string(output))
}

func convertConfig(clash ClashConfig) SingBoxConfig {
	cfg := SingBoxConfig{
		Log: SingBoxLog{
			Level:     "info",
			Timestamp: true,
		},
		DNS: buildDNS(),
		Inbounds: []SingBoxInbound{
			{
				Type:                     "tun",
				Tag:                      "tun-in",
				Inet4Address:             "172.19.0.1/30",
				Stack:                    "system",
				AutoDetectInterface:      true,
				Sniff:                    true,
				SniffOverrideDestination: true,
			},
		},
		Experimental: SingBoxExperimental{
			ClashAPI: &SingBoxClashAPI{
				ExternalController: "127.0.0.1:9090",
			},
		},
	}

	// Convert proxies using xmdhs/clash2singbox library
	proxyOutbounds := convertProxies(clash)

	// Convert proxy-groups
	groupOutbounds := convertGroups(clash.ProxyGroups, clash.ProxyProviders)

	// Groups first, then proxies
	var outbounds []interface{}
	outbounds = append(outbounds, groupOutbounds...)
	outbounds = append(outbounds, proxyOutbounds...)

	// Add built-in outbounds
	outbounds = append(outbounds,
		map[string]interface{}{"type": "direct", "tag": "DIRECT"},
		map[string]interface{}{"type": "block", "tag": "REJECT"},
		map[string]interface{}{"type": "dns", "tag": "dns-out"},
	)

	cfg.Outbounds = outbounds

	// Convert rules
	route, final := convertRules(clash.Rules, clash.RuleProviders)
	route.AutoDetectInterface = true
	if final != "" {
		route.Final = final
	} else {
		route.Final = "PROXY"
	}
	// Prepend DNS hijack rule
	dnsRule := SingBoxRouteRule{
		Protocol: []string{"dns"},
		Outbound: "dns-out",
	}
	route.Rules = append([]SingBoxRouteRule{dnsRule}, route.Rules...)
	cfg.Route = route

	return cfg
}

func buildDNS() SingBoxDNS {
	return SingBoxDNS{
		Servers: []SingBoxDNSServer{
			{
				Tag:             "proxy-dns",
				Address:         "https://dns.google/dns-query",
				AddressResolver: "direct-dns",
				Detour:          "PROXY",
			},
			{
				Tag:             "direct-dns",
				Address:         "https://dns.alidns.com/dns-query",
				Detour:          "DIRECT",
			},
			{
				Tag:     "block-dns",
				Address: "rcode://success",
			},
		},
		Rules: []SingBoxDNSRule{
			{
				Outbound: "any",
				Server:   "direct-dns",
			},
			{
				DomainSuffix: []string{".cn"},
				Server:       "direct-dns",
			},
		},
	}
}

func convertProxies(cfg ClashConfig) []interface{} {
	// Build clash.Clash struct for the library
	clashGroups := make([]clashmodel.ProxyGroup, len(cfg.ProxyGroups))
	for i, g := range cfg.ProxyGroups {
		clashGroups[i] = clashmodel.ProxyGroup{
			Name:    g.Name,
			Type:    g.Type,
			Proxies: g.Proxies,
		}
	}

	clashObj := clashmodel.Clash{
		Proxies:    cfg.Proxies,
		ProxyGroup: clashGroups,
	}

	singboxOuts, err := convert.Clash2sing(clashObj)
	if err != nil {
		log.Printf("Warning: some proxies failed to convert: %v", err)
	}

	var result []interface{}
	for _, ob := range singboxOuts {
		result = append(result, ob)
	}
	return result
}

func convertGroups(groups []ProxyGroup, providers map[string]Provider) []interface{} {
	var result []interface{}

	for _, group := range groups {
		ob := map[string]interface{}{
			"tag": group.Name,
		}

		// Build outbounds list
		var outbounds []string
		outbounds = append(outbounds, group.Proxies...)
		// Add provider-based proxy names as outbound references
		for _, useName := range group.Use {
			outbounds = append(outbounds, "{"+useName+"}")
		}

		switch group.Type {
		case "select":
			ob["type"] = "selector"
			ob["outbounds"] = outbounds
		case "url-test":
			ob["type"] = "urltest"
			ob["outbounds"] = outbounds
			if group.URL != "" {
				ob["url"] = group.URL
			} else {
				ob["url"] = "https://www.gstatic.com/generate_204"
			}
			if group.Interval > 0 {
				ob["interval"] = fmt.Sprintf("%ds", group.Interval)
			}
			if group.Tolerance > 0 {
				ob["tolerance"] = group.Tolerance
			}
		case "fallback":
			ob["type"] = "urltest"
			ob["outbounds"] = outbounds
			if group.URL != "" {
				ob["url"] = group.URL
			} else {
				ob["url"] = "https://www.gstatic.com/generate_204"
			}
			if group.Interval > 0 {
				ob["interval"] = fmt.Sprintf("%ds", group.Interval)
			}
		case "load-balance":
			ob["type"] = "urltest"
			ob["outbounds"] = outbounds
			if group.URL != "" {
				ob["url"] = group.URL
			} else {
				ob["url"] = "https://www.gstatic.com/generate_204"
			}
			if group.Interval > 0 {
				ob["interval"] = fmt.Sprintf("%ds", group.Interval)
			}
		case "relay":
			// relay is not directly supported in sing-box, use selector as fallback
			ob["type"] = "selector"
			ob["outbounds"] = outbounds
		default:
			ob["type"] = "selector"
			ob["outbounds"] = outbounds
		}

		result = append(result, ob)
	}

	return result
}

func convertRules(rules []string, ruleProviders map[string]RuleProvider) (SingBoxRoute, string) {
	var route SingBoxRoute
	final := ""

	// Collect rules grouped by outbound for merging
	type ruleKey struct {
		ruleType string
		outbound string
	}
	mergeMap := make(map[ruleKey]*SingBoxRouteRule)
	var orderedKeys []ruleKey

	for _, rule := range rules {
		parts := strings.Split(rule, ",")
		if len(parts) < 2 {
			continue
		}

		ruleType := strings.TrimSpace(parts[0])
		var value, outbound string

		if ruleType == "MATCH" {
			if len(parts) >= 2 {
				final = strings.TrimSpace(parts[1])
			}
			continue
		}

		if len(parts) >= 3 {
			value = strings.TrimSpace(parts[1])
			outbound = strings.TrimSpace(parts[len(parts)-1])
			// Handle no-resolve suffix
			if outbound == "no-resolve" {
				if len(parts) >= 4 {
					outbound = strings.TrimSpace(parts[len(parts)-2])
				} else {
					// Malformed rule with no-resolve but no proper outbound
					continue
				}
			}
		} else {
			continue
		}

		key := ruleKey{ruleType: ruleType, outbound: outbound}

		existing, ok := mergeMap[key]
		if !ok {
			newRule := &SingBoxRouteRule{Outbound: outbound}
			mergeMap[key] = newRule
			orderedKeys = append(orderedKeys, key)
			existing = newRule
		}

		switch ruleType {
		case "DOMAIN":
			existing.Domain = append(existing.Domain, value)
		case "DOMAIN-SUFFIX":
			existing.DomainSuffix = append(existing.DomainSuffix, value)
		case "DOMAIN-KEYWORD":
			existing.DomainKeyword = append(existing.DomainKeyword, value)
		case "IP-CIDR", "IP-CIDR6":
			existing.IPCidr = append(existing.IPCidr, value)
		case "GEOIP":
			existing.GeoIP = append(existing.GeoIP, strings.ToLower(value))
		case "SRC-IP-CIDR":
			existing.SourceIPCidr = append(existing.SourceIPCidr, value)
		case "PROCESS-NAME":
			existing.ProcessName = append(existing.ProcessName, value)
		case "RULE-SET":
			existing.RuleSet = append(existing.RuleSet, value)
		default:
			log.Printf("Warning: unsupported rule type %s", ruleType)
		}
	}

	// Build route rules in order
	for _, key := range orderedKeys {
		rule := mergeMap[key]
		if rule.Domain != nil || rule.DomainSuffix != nil || rule.DomainKeyword != nil ||
			rule.IPCidr != nil || rule.GeoIP != nil || rule.SourceIPCidr != nil ||
			rule.ProcessName != nil || rule.RuleSet != nil {
			route.Rules = append(route.Rules, *rule)
		}
	}

	// Convert rule-providers to rule_set
	for name, provider := range ruleProviders {
		ruleSet := SingBoxRuleSet{
			Tag:            name,
			Type:           "remote",
			Format:         "binary",
			DownloadDetour: "DIRECT",
		}

		url := mapRuleProviderURL(provider.URL)
		if url != "" {
			ruleSet.URL = url
		} else {
			log.Printf("Warning: cannot map rule-provider URL for %s: %s, skipping", name, provider.URL)
			continue
		}

		route.RuleSet = append(route.RuleSet, ruleSet)
	}

	return route, final
}

func mapRuleProviderURL(url string) string {
	loyalsoldierPrefix := "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/"
	metaCubeXBase := "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/sing/"

	if strings.HasPrefix(url, loyalsoldierPrefix) {
		filename := strings.TrimPrefix(url, loyalsoldierPrefix)
		filename = strings.TrimSuffix(filename, ".txt")
		knownMappings := map[string]string{
			"reject":       "geo/geosite/category-ads-all.srs",
			"icloud":       "geo/geosite/icloud.srs",
			"apple":        "geo/geosite/apple.srs",
			"google":       "geo/geosite/google.srs",
			"proxy":        "geo/geosite/geolocation-!cn.srs",
			"direct":       "geo/geosite/cn.srs",
			"private":      "geo/geosite/private.srs",
			"gfw":          "geo/geosite/gfw.srs",
			"tld-not-cn":   "geo/geosite/tld-!cn.srs",
			"telegramcidr": "geo/geoip/telegram.srs",
			"cncidr":       "geo/geoip/cn.srs",
			"lancidr":      "geo/geoip/private.srs",
			"applications": "geo/geosite/category-games@cn.srs",
		}
		if mapped, ok := knownMappings[filename]; ok {
			return metaCubeXBase + mapped
		}
	}

	if strings.HasSuffix(url, ".srs") {
		return url
	}

	return ""
}
