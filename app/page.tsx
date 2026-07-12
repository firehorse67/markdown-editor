import type { Metadata } from "next";
import { EditorLoader } from "@/components/editor/EditorLoader";

export const metadata: Metadata = {
  title: "Markdown Editor",
};

export default function Page() {
  return <EditorLoader />;
}
