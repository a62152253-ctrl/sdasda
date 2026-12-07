import { rankCanvasActions } from './commandSearch';

export interface CanvasActionDefinition {
  id: string;
  label: string;
  shortcut?: string;
  keywords?: string[];
  category: 'Edycja' | 'Widok' | 'Narzędzia' | 'Plik' | 'Warstwy' | 'Biblioteka' | 'Szablony';
  perform: () => void;
}

export class ActionRegistry {
  private actions = new Map<string, CanvasActionDefinition>();

  register(action: CanvasActionDefinition): void {
    this.actions.set(action.id, action);
  }

  registerMany(actions: CanvasActionDefinition[]): void {
    for (const action of actions) {
      this.register(action);
    }
  }

  execute(id: string): boolean {
    const action = this.actions.get(id);
    if (!action) return false;
    action.perform();
    return true;
  }

  getAll(): CanvasActionDefinition[] {
    return Array.from(this.actions.values());
  }

  search(query: string): CanvasActionDefinition[] {
    return rankCanvasActions(this.getAll(), query, this.actions.size);
  }

  clear(): void {
    this.actions.clear();
  }
}
