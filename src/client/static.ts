// CLI / デモ用: HTML に埋め込まれた集計済みデータをそのまま表示する
import type { WrappedData } from "../shared/types.ts";
import { mount } from "./app.ts";

const data = (window as unknown as { __WRAPPED__: WrappedData | null }).__WRAPPED__;
if (data) mount(data);
