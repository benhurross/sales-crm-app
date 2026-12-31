import { EyeOff, FileImage, FilePen, FileSignature, FileType2, Hash, LayoutGrid, Merge, Minimize2, Scissors, type LucideIcon } from "lucide-react";

export const TOOLS = ["merge", "split", "organize", "compress", "fill", "sign", "redact", "word", "images", "stamp"] as const;
export type ToolKey = (typeof TOOLS)[number];

export const TOOL_ICONS: Record<ToolKey, LucideIcon> = {
  merge: Merge,
  split: Scissors,
  organize: LayoutGrid,
  compress: Minimize2,
  fill: FilePen,
  sign: FileSignature,
  redact: EyeOff,
  word: FileType2,
  images: FileImage,
  stamp: Hash,
};
