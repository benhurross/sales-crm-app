"use client";

import type { ComponentType } from "react";
import { ToolFrame } from "../_components/tool-frame";
import type { ToolKey } from "../_components/tools";
import { CompressTool } from "../_tools/compress";
import { FillTool } from "../_tools/fill";
import { ImagesTool } from "../_tools/images";
import { MergeTool } from "../_tools/merge";
import { OrganizeTool } from "../_tools/organize";
import { RedactTool } from "../_tools/redact";
import { SignTool } from "../_tools/sign";
import { SplitTool } from "../_tools/split";
import { StampTool } from "../_tools/stamp";
import { WordTool } from "../_tools/word";

const COMPONENTS: Record<ToolKey, ComponentType> = {
  merge: MergeTool,
  split: SplitTool,
  organize: OrganizeTool,
  compress: CompressTool,
  fill: FillTool,
  sign: SignTool,
  redact: RedactTool,
  word: WordTool,
  images: ImagesTool,
  stamp: StampTool,
};

export function ToolPage({ tool }: { tool: ToolKey }) {
  const Tool = COMPONENTS[tool];
  return (
    <ToolFrame tool={tool}>
      <Tool />
    </ToolFrame>
  );
}
