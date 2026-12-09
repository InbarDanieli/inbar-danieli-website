"use client";
import { useEffect } from "react";
import { profile, profileMarkdown } from "@/app/(helpers)/profile";

// Exposes read-only site tools to browser agents via WebMCP
// (document.modelContext.registerTool). No-op in browsers without support.

type ToolResult = { content: { type: "text"; text: string }[] };
type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
};
type ModelContext = {
  registerTool: (tool: Tool) => unknown;
  unregisterTool?: (name: string) => unknown;
};

const text = (value: unknown): ToolResult => ({
  content: [
    {
      type: "text",
      text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
    },
  ],
});

const emptySchema = { type: "object", properties: {} };
const readOnly = { readOnlyHint: true };

const tools: Tool[] = [
  {
    name: "get_profile",
    description:
      "Get Inbar Danieli's profile: name, job title, bio, projects, technology stack and contact links, as markdown.",
    inputSchema: emptySchema,
    annotations: readOnly,
    execute: async () => text(profileMarkdown()),
  },
  {
    name: "list_projects",
    description: "List Inbar Danieli's portfolio projects with links and descriptions.",
    inputSchema: emptySchema,
    annotations: readOnly,
    execute: async () =>
      text(profile.projects.map(({ title, url, description }) => ({ title, url, description }))),
  },
  {
    name: "get_contact_info",
    description: "Get ways to contact Inbar Danieli (email and social profiles).",
    inputSchema: emptySchema,
    annotations: readOnly,
    execute: async () => text({ email: profile.email, links: profile.links }),
  },
];

export default function WebMcp() {
  useEffect(() => {
    const mc: ModelContext | undefined =
      (document as unknown as { modelContext?: ModelContext }).modelContext ??
      (navigator as unknown as { modelContext?: ModelContext }).modelContext;
    if (!mc?.registerTool) return;

    for (const tool of tools) {
      try {
        mc.registerTool(tool);
      } catch {
        // already registered (e.g. fast refresh) or unsupported shape
      }
    }
    return () => {
      for (const tool of tools) {
        try {
          mc.unregisterTool?.(tool.name);
        } catch {}
      }
    };
  }, []);

  return null;
}
