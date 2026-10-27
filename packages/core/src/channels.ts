/**
 * Channel helpers for what a settings value points at. The picker only offers
 * the kinds a field asks for, but a save can name any channel, so the bot checks
 * the kind itself.
 */

/** discord.js's ChannelType values, as plain numbers so this stays free of discord.js. */
const TYPE_IDS = { text: 0, voice: 2, category: 4, announcement: 5, forum: 15 } as const;

/**
 * An announcement channel is a text channel with a follow button, so a field that
 * wants text accepts both.
 */
const ACCEPTED: Record<string, readonly number[]> = {
  text: [TYPE_IDS.text, TYPE_IDS.announcement],
  voice: [TYPE_IDS.voice],
  category: [TYPE_IDS.category],
  announcement: [TYPE_IDS.announcement],
  forum: [TYPE_IDS.forum],
};

/** A field that names no kinds accepts every channel. */
export function matchesChannelTypes(channelType: number, types: readonly string[]): boolean {
  if (types.length === 0) return true;
  return types.some((type) => ACCEPTED[type]?.includes(channelType) ?? false);
}

interface SettingNode {
  kind: string;
  types?: unknown;
  fields?: unknown;
  of?: unknown;
}

export interface ChosenChannel {
  id: string;
  path: string;
  /** The kinds the field accepts, such as `["text"]`. */
  types: readonly string[];
}

/** Every channel a settings value names, with the path of the setting and the kinds that setting accepts. Read from the described schema, so a module needs no code of its own to be covered. */
export function chosenChannels(node: SettingNode, value: unknown, path = ""): ChosenChannel[] {
  if (node.kind === "channel") {
    if (typeof value !== "string" || value === "") return [];
    const types = Array.isArray(node.types) ? node.types.filter((type): type is string => typeof type === "string") : [];
    return [{ id: value, path, types }];
  }

  if (node.kind === "array" && Array.isArray(value) && typeof node.of === "object" && node.of !== null) {
    return value.flatMap((item, index) => chosenChannels(node.of as SettingNode, item, `${path}[${index}]`));
  }

  if (node.kind === "object" && typeof node.fields === "object" && node.fields !== null && typeof value === "object" && value !== null) {
    return Object.entries(node.fields as Record<string, SettingNode>).flatMap(([key, child]) => {
      const own = Object.hasOwn(value, key) ? (value as Record<string, unknown>)[key] : undefined;
      return chosenChannels(child, own, path ? `${path}.${key}` : key);
    });
  }
  return [];
}
