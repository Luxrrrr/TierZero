import type { Guild } from "discord.js";
import { chosenChannels, matchesChannelTypes, type FieldDescriptor, type FieldError } from "@tier0/core";

const KIND_NAMES: Record<number, string> = {
  0: "a text channel",
  2: "a voice channel",
  4: "a category",
  5: "an announcement channel",
  13: "a stage channel",
  15: "a forum channel",
};

const WANTED: Record<string, string> = {
  text: "a text channel",
  voice: "a voice channel",
  category: "a category",
  announcement: "an announcement channel",
  forum: "a forum channel",
};

/**
 * A channel setting only offers the right kinds in its picker, but a save can
 * name any channel, such as the voice channel a sticky message was never able
 * to post in. Only a channel newly added to a setting is checked, so saving a
 * page whose channels were chosen earlier changes nothing. A channel the bot
 * cannot see is left alone: the setting is not wrong, the bot just cannot tell.
 */
export function channelKindProblems(guild: Guild, descriptor: FieldDescriptor, next: unknown, before: unknown): FieldError[] {
  const had = new Set(chosenChannels(descriptor, before).map((entry) => `${entry.path}:${entry.id}`));
  const problems: FieldError[] = [];
  for (const entry of chosenChannels(descriptor, next)) {
    if (had.has(`${entry.path}:${entry.id}`)) continue;
    const channel = guild.channels?.cache.get(entry.id);
    if (!channel || matchesChannelTypes(channel.type, entry.types)) continue;
    const wanted = entry.types.map((type) => WANTED[type] ?? type).join(" or ");
    problems.push({ path: entry.path, message: `#${channel.name} is ${KIND_NAMES[channel.type] ?? "not that kind of channel"}. Pick ${wanted}.` });
  }
  return problems;
}
