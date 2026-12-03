import { isDesktop } from "./desktop";
import type { Paper } from "./types";

export { isDesktop };

/** Shown in the browser preview, which cannot reach Windows printers. */
const DEMO = ["XPrinter XP-80C", "POS-58", "Microsoft Print to PDF"];

const invoke = async <T,>(command: string, args?: Record<string, unknown>) => {
  const { invoke: call } = await import("@tauri-apps/api/core");
  return call<T>(command, args);
};

export type PrinterList = { names: string[]; demo: boolean };

/**
 * Printer names from Windows, read in a hidden background process: the register
 * never waits on PowerShell, and no console flashes over the screen.
 */
export async function listPrinters(): Promise<PrinterList> {
  if (!isDesktop()) return { names: DEMO, demo: true };
  return { names: await invoke<string[]>("list_printers"), demo: false };
}

export async function printReceipt(printer: string, paper: Paper, lines: string[]) {
  if (!isDesktop()) throw new Error("Printing needs the desktop app");
  await invoke("print_receipt", { job: { printer, paper, lines } });
}

export async function setAutostart(enabled: boolean) {
  if (!isDesktop()) throw new Error("Autostart needs the desktop app");
  await invoke("set_autostart", { enabled });
}
