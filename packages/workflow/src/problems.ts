import { isIf, layoutOf } from "./layout.js";
import type { Step } from "./steps.js";

/**
 * What a list of steps cannot do, as sentences for the owner. Nothing here is
 * refused when saving, because a half-built workflow is a normal thing to keep
 * and settings that stop validating switch a feature off. The dashboard shows
 * these beside the row instead, so a step that can never work is not found out
 * by waiting for it.
 */

/** What a trigger gives a step to work on. */
interface Offers {
  /** A member who is in the server, so a step can change them or message them. */
  member: boolean;
  /** A member who is no longer there, which only a leave or a ban has. */
  gone?: boolean;
  /** A channel, so "Here" has somewhere to post. */
  channel: boolean;
  /** A message, so it can be reacted to, pinned, deleted or read. */
  message: boolean;
}

const OFFERS: Record<string, Offers> = {
  memberJoin: { member: true, channel: false, message: false },
  memberLeave: { member: false, gone: true, channel: false, message: false },
  message: { member: true, channel: true, message: true },
  reaction: { member: true, channel: true, message: true },
  role: { member: true, channel: false, message: false },
  voice: { member: true, channel: true, message: false },
  thread: { member: true, channel: true, message: false },
  boost: { member: true, channel: false, message: false },
  ban: { member: false, gone: true, channel: false, message: false },
  schedule: { member: false, channel: false, message: false },
  // A command is answered where it was used, by the member who used it.
  command: { member: true, channel: true, message: false },
};

const NOTHING: Offers = { member: true, channel: true, message: true };

/** The kind of trigger a list of steps runs under: an automation's trigger, or `command`. */
export function offersOf(trigger: string): Offers {
  return OFFERS[trigger] ?? NOTHING;
}

const needsMember = (offers: Offers, what: string): string | null => {
  if (offers.member) return null;
  return offers.gone ? `can't ${what}, because the member has already left or been banned.` : `can't ${what}, because this trigger has no member.`;
};

/** The problems with a list of steps, in order, each starting with the step it is about. `names` lets a Run step be checked against the workflows that exist. */
export function stepProblems(steps: readonly Step[], trigger: string, names?: readonly string[]): string[] {
  const offers = offersOf(trigger);
  const layout = layoutOf(steps.map((step) => step.type));
  const found: string[] = [];

  steps.forEach((step, index) => {
    const add = (problem: string | null) => {
      if (problem) found.push(`Step ${index + 1} ${problem}`);
    };
    const last = index === steps.length - 1;

    switch (step.type) {
      case "message":
        if (step.where === "channel") add(step.channel ? null : "sends to a channel, but none is picked.");
        else if (step.where === "dm") add(needsMember(offers, "send a direct message"));
        else if (trigger !== "command" && !offers.channel) add('is set to send "Here", but this trigger has no channel. Pick a channel instead.');
        break;
      case "role":
        add(step.role ? null : "has no role picked.");
        add(needsMember(offers, "change a role"));
        break;
      case "react":
        add(step.emoji ? null : "has no emoji picked.");
        add(offers.message ? null : "has no message to react to.");
        break;
      case "delete":
        add(offers.message ? null : "has no message to delete.");
        break;
      case "pin":
        add(offers.message ? null : "has no message to pin.");
        break;
      case "thread":
        add(offers.message ? null : "has no message to start a thread on.");
        break;
      case "timeout":
        add(needsMember(offers, "time anyone out"));
        break;
      case "nickname":
        add(needsMember(offers, "change a nickname"));
        break;
      case "voice":
        add(step.voiceTo ? null : "has no voice channel picked.");
        add(needsMember(offers, "move anyone"));
        break;
      case "variable":
        add(step.setName ? null : "has no counter named.");
        if (step.setName && trigger === "schedule" && (step.setScope ?? "member") === "member") add("keeps its counter for each member, but a schedule has no member. Keep it for the whole server.");
        break;
      case "wait":
        add(last ? "waits at the end, so nothing follows it." : null);
        break;
      case "run":
        if (!step.workflowName?.trim()) add("names no workflow to run.");
        else if (names && !names.includes(step.workflowName)) add(`runs "${step.workflowName}", but no workflow on that name is on.`);
        break;
      case "ifRole":
        add(step.ifRole ? null : "has no role picked.");
        add(needsMember(offers, "check a role"));
        break;
      case "ifChannel":
        add(step.ifChannel ? null : "has no channel picked.");
        add(offers.channel ? null : "asks about a channel, but this trigger has none.");
        break;
      case "ifWords":
        add((step.ifWords ?? []).some((word) => word.trim() !== "") ? null : "has no words to look for.");
        if (trigger !== "command") add(offers.message ? null : "looks at a message, but this trigger has none.");
        break;
      case "ifVariable":
        add(step.testName ? null : "has no counter named.");
        if (step.testName && trigger === "schedule" && (step.testScope ?? "member") === "member") add("checks a counter kept for each member, but a schedule has no member.");
        break;
      case "else":
        if (!layout.matched[index]) add("is an Else with no If above it, or a second Else for the same If.");
        break;
      case "endif":
        if (!layout.matched[index]) add("is an End if with no If above it.");
        break;
      default:
        break;
    }

    if (isIf(step.type) && layout.endOf[index]! >= steps.length) {
      add("is an If that is never closed with an End if, so it holds back every step after it when it is not true.");
    }
  });

  return found;
}
