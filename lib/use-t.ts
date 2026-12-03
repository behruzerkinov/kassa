import { translate, type MsgKey } from "./i18n";
import { useStore } from "./store";

export function useT() {
  const { settings } = useStore();
  return (key: MsgKey, vars?: Record<string, string | number>) =>
    translate(settings.locale, key, vars);
}
