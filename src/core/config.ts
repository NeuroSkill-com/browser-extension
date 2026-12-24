// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026–2027 NeuroSkill.com

import { DEFAULT_CONFIG, type BrowserConfig } from "./types";

const STORAGE_KEY = "neuroskill_config";

/** Load config from browser extension storage, merging with defaults. */
export async function loadConfig(): Promise<BrowserConfig> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const stored = result[STORAGE_KEY] as Partial<BrowserConfig> | undefined;
    return { ...DEFAULT_CONFIG, ...stored };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

/** Persist config to browser extension storage. */
export async function saveConfig(config: BrowserConfig): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: config });
}

/** Where the NeuroSkill app serves its API unless SKILL_DAEMON_ADDR moves it. */
export const APP_PORT = 18444;

/** The configured port, or the app's. */
export async function discoverDaemonPort(config: BrowserConfig): Promise<number> {
  return config.daemonPort > 0 ? config.daemonPort : APP_PORT;
}

export function getBrowserEventsUrl(config: BrowserConfig, port: number): string {
  return `http://${config.daemonHost}:${port}/v1/activity/browser-events`;
}
