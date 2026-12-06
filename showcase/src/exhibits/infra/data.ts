/**
 * PLACEHOLDER DATA for the private cloud exhibit.
 *
 * The platform this describes is real in shape: Proxmox, OPNsense, UniFi,
 * Netgear switching, VLANs, IPS/IDS, a 50 TB NAS, a local LLM and a VPN. The
 * figures, names, addresses and capacities here are invented so the scene has
 * something to show. Replace them with what you are happy to publish.
 */

export const IS_PLACEHOLDER_DATA = true;

export interface Zone {
	id: string;
	label: string;
	/** VLAN identifier, as it would be on the switch. */
	vlan: number;
	colour: number;
	/** Centre of the zone on the floor. */
	position: [number, number];
	size: [number, number];
	purpose: string;
}

export const ZONES: Zone[] = [
	{ id: 'lan', label: 'Trusted', vlan: 10, colour: 0x6ea8ff, position: [-2.9, -1.7], size: [2.3, 1.7], purpose: 'Personal devices and administration' },
	{ id: 'servers', label: 'Servers', vlan: 20, colour: 0x5ad1a0, position: [0, -2.3], size: [2.6, 1.7], purpose: 'Hypervisor, storage and inference' },
	{ id: 'iot', label: 'Smart home', vlan: 30, colour: 0xf2c66b, position: [2.9, -1.7], size: [2.3, 1.7], purpose: 'Home automation and sensors' },
	{ id: 'media', label: 'Media', vlan: 40, colour: 0xb58cff, position: [-2.9, 1.7], size: [2.3, 1.7], purpose: 'Media automation and playback' },
	{ id: 'guest', label: 'Guest', vlan: 50, colour: 0x6b7c93, position: [0, 2.3], size: [2.6, 1.7], purpose: 'Untrusted devices, internet only' },
	{ id: 'vpn', label: 'VPN', vlan: 60, colour: 0x4fd1c5, position: [2.9, 1.7], size: [2.3, 1.7], purpose: 'Remote clients after authentication' },
];

export interface Device {
	id: string;
	label: string;
	zone: string;
	kind: 'firewall' | 'hypervisor' | 'nas' | 'llm' | 'switch' | 'ap' | 'hub' | 'service' | 'gateway';
	detail: string;
	/** Offset from the zone centre. */
	offset: [number, number];
}

export const DEVICES: Device[] = [
	{ id: 'firewall', label: 'OPNsense firewall', zone: 'core', kind: 'firewall', detail: 'Gateway, VLAN routing, VPN termination and IPS/IDS inspection for every flow that crosses a zone.', offset: [0, 0] },
	{ id: 'proxmox', label: 'Proxmox hypervisor', zone: 'servers', kind: 'hypervisor', detail: 'Virtualised compute for the services below, with snapshots and resource limits per guest.', offset: [-0.75, -0.25] },
	{ id: 'nas', label: 'NAS, 50 TB', zone: 'servers', kind: 'nas', detail: 'Twelve bays presented as a self-hosted cloud: file sync, photos, backups and media storage.', offset: [0.05, -0.3] },
	{ id: 'llm', label: 'Local LLM', zone: 'servers', kind: 'llm', detail: 'llama.cpp serving a quantised model on local hardware. Nothing leaves the network.', offset: [0.8, -0.25] },
	{ id: 'switch', label: 'Netgear switching', zone: 'servers', kind: 'switch', detail: 'Trunks carrying every VLAN to the firewall, with the access ports that untag them.', offset: [0, 0.55] },
	{ id: 'ap', label: 'UniFi access points', zone: 'lan', kind: 'ap', detail: 'Wireless clients are placed on a VLAN by which network they join, not by which port they use.', offset: [0.55, 0.35] },
	{ id: 'ha', label: 'Home Assistant', zone: 'iot', kind: 'hub', detail: 'Automation hub on the smart home VLAN, with devices that cannot reach the servers zone.', offset: [-0.35, 0] },
	{ id: 'media', label: 'Media automation', zone: 'media', kind: 'service', detail: 'Request, indexing, download and library refresh, isolated from the trusted network.', offset: [0, 0] },
	{ id: 'vpn-gw', label: 'VPN gateway', zone: 'vpn', kind: 'gateway', detail: 'Remote clients authenticate, then land on their own VLAN with rules that differ from the trusted network.', offset: [0, 0] },
];

export interface Vm {
	id: string;
	name: string;
	cores: number;
	memoryGb: number;
	running: boolean;
}

export const VMS: Vm[] = [
	{ id: 'cloud', name: 'Self-hosted cloud', cores: 4, memoryGb: 8, running: true },
	{ id: 'automation', name: 'Automation stack', cores: 2, memoryGb: 4, running: true },
	{ id: 'monitoring', name: 'Monitoring and logs', cores: 2, memoryGb: 4, running: true },
];

export const NAS = {
	rawTb: 50,
	bays: 12,
	/** Placeholder: replace with the real figure. */
	usedTb: 31,
} as const;

export interface Rule {
	id: string;
	from: string;
	to: string;
	allowed: boolean;
	label: string;
}

export const RULES: Rule[] = [
	{ id: 'iot-servers', from: 'iot', to: 'servers', allowed: false, label: 'Smart home to servers' },
	{ id: 'guest-lan', from: 'guest', to: 'lan', allowed: false, label: 'Guest to trusted' },
	{ id: 'vpn-servers', from: 'vpn', to: 'servers', allowed: true, label: 'VPN to servers' },
	{ id: 'media-lan', from: 'media', to: 'lan', allowed: false, label: 'Media to trusted' },
];

/** Flows the simulation draws from. `wan` is the internet side of the firewall. */
export const FLOWS: { from: string; to: string; weight: number }[] = [
	{ from: 'lan', to: 'servers', weight: 4 },
	{ from: 'servers', to: 'wan', weight: 3 },
	{ from: 'iot', to: 'servers', weight: 3 },
	{ from: 'guest', to: 'wan', weight: 3 },
	{ from: 'guest', to: 'lan', weight: 2 },
	{ from: 'media', to: 'wan', weight: 2 },
	{ from: 'media', to: 'lan', weight: 2 },
	{ from: 'vpn', to: 'servers', weight: 3 },
	{ from: 'wan', to: 'servers', weight: 3 },
];

export const LLM = {
	/** Placeholder model description. */
	model: '7B instruct, 4-bit quantised',
	engine: 'llama.cpp',
	/** Placeholder throughput. */
	tokensPerSecond: 38,
	prompts: [
		{
			prompt: 'Summarise last night’s alerts.',
			response:
				'Three flows were blocked by the intrusion prevention rules between 02:10 and 04:40. Two were outbound requests from the smart home VLAN to an unfamiliar host, and one was a port scan from the internet side. No service was affected and the rules were not changed.',
		},
		{
			prompt: 'Which VLAN has the most traffic?',
			response:
				'The servers VLAN carries the most, because every backup and media request ends there. The trusted VLAN is second. The guest VLAN only ever reaches the internet, which is what the rules are for.',
		},
		{
			prompt: 'Draft a maintenance note for the NAS.',
			response:
				'Storage maintenance is scheduled for Sunday at 02:00. A scrub of the array will run for roughly four hours. Services stay available, but sync and backups will be slower than usual until it finishes.',
		},
	],
} as const;
