import type { CanvasTool, ToolContext, ToolId } from '../core/types';

export type ToolLifecycleState = 'idle' | 'active' | 'operating';

export class ToolRegistry {
  private tools = new Map<string, CanvasTool>();
  private activeTool: CanvasTool | null = null;
  private context: ToolContext | null = null;
  private lifecycleState: ToolLifecycleState = 'idle';
  private listeners = new Set<(activeId: ToolId | null, state: ToolLifecycleState) => void>();

  setContext(context: ToolContext): void {
    this.context = context;
  }

  register(tool: CanvasTool): void {
    this.tools.set(tool.id, tool);
  }

  registerMany(tools: CanvasTool[]): void {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  get(id: string): CanvasTool | undefined {
    return this.tools.get(id);
  }

  getAll(): CanvasTool[] {
    return Array.from(this.tools.values());
  }

  subscribe(listener: (activeId: ToolId | null, state: ToolLifecycleState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const activeId = (this.activeTool?.id as ToolId | undefined) ?? null;
    for (const listener of this.listeners) {
      listener(activeId, this.lifecycleState);
    }
  }

  activate(id: ToolId): CanvasTool | null {
    const next = this.tools.get(id);
    if (!next || !this.context) return null;

    if (this.activeTool === next) return next;

    if (this.activeTool) {
      if (this.lifecycleState === 'operating') {
        try {
          this.activeTool.cancel();
        } catch {
          // Ensure tool switch never breaks on faulty tool cleanup
        }
      }
      this.activeTool.deactivate();
    }

    this.activeTool = next;
    this.lifecycleState = 'active';
    next.activate(this.context);
    this.emit();
    return next;
  }

  beginOperation(): void {
    if (!this.activeTool) return;
    this.lifecycleState = 'operating';
    this.emit();
  }

  commitOperation(): void {
    if (!this.activeTool) return;
    this.lifecycleState = 'active';
    this.emit();
  }

  cancelOperation(): void {
    if (this.activeTool && this.lifecycleState === 'operating') {
      try {
        this.activeTool.cancel();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.lifecycleState = this.activeTool ? 'active' : 'idle';
    this.emit();
  }

  getLifecycleState(): ToolLifecycleState {
    return this.lifecycleState;
  }

  getActive(): CanvasTool | null {
    return this.activeTool;
  }

  getActiveId(): ToolId | null {
    return (this.activeTool?.id as ToolId | undefined) ?? null;
  }
}
