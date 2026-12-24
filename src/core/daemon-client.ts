// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026–2027 NeuroSkill.com

import { discoverDaemonPort, getBrowserEventsUrl } from "./config";
import type { BrowserConfig, BrowserEvent } from "./types";

/** The app answered; it is not running; or it refused the token (pair again). */
export type Connection = "connected" | "disconnected" | "unauthorized";

export interface DaemonStatus {
  connected: boolean;
  connection: Connection;
  eventsSent: number;
}

let connection: Connection = "disconnected";
let eventsSent = 0;

export function getDaemonStatus(): DaemonStatus {
  return { connected: connection === "connected", connection, eventsSent };
}

function note(resp: Response): void {
  if (resp.ok) connection = "connected";
  else if (resp.status === 401) connection = "unauthorized";
}

function authHeaders(config: BrowserConfig, json: boolean): Record<string, string> {
  const headers: Record<string, string> = json ? { "Content-Type": "application/json" } : {};
  if (config.authToken) headers["Authorization"] = `Bearer ${config.authToken}`;
  return headers;
}

/** Send a batch of browser events to the NeuroSkill app. False: keep them for later. */
export async function sendBatch(
  config: BrowserConfig,
  events: BrowserEvent[],
): Promise<boolean> {
  if (events.length === 0) return true;

  const port = await discoverDaemonPort(config);
  try {
    const resp = await fetch(getBrowserEventsUrl(config, port), {
      method: "POST",
      headers: authHeaders(config, true),
      body: JSON.stringify(events),
      signal: AbortSignal.timeout(3000),
    });
    note(resp);
    if (resp.ok) eventsSent += events.length;
    return resp.ok;
  } catch {
    connection = "disconnected";
    return false;
  }
}

/** Fetch JSON from one of the app's brain endpoints. */
export async function brainGet<T>(
  config: BrowserConfig,
  path: string,
  body?: Record<string, unknown>,
): Promise<T | null> {
  const port = await discoverDaemonPort(config);
  const base = `http://${config.daemonHost}:${port}/v1`;
  try {
    const resp = body
      ? await fetch(`${base}${path}`, {
          method: "POST",
          headers: authHeaders(config, true),
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(3000),
        })
      : await fetch(`${base}${path}`, {
          headers: authHeaders(config, true),
          signal: AbortSignal.timeout(3000),
        });
    note(resp);
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

/** Check that the app answers and accepts the token. */
export async function checkConnection(config: BrowserConfig): Promise<Connection> {
  const port = await discoverDaemonPort(config);
  try {
    const resp = await fetch(`http://${config.daemonHost}:${port}/v1/activity/current-window`, {
      headers: authHeaders(config, false),
      signal: AbortSignal.timeout(3000),
    });
    connection = resp.ok ? "connected" : resp.status === 401 ? "unauthorized" : "disconnected";
  } catch {
    connection = "disconnected";
  }
  return connection;
}
