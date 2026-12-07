import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractJsonBlock,
  repairAndParseJsonObject,
  stripReasoningThinkTags,
} from '../src/canvas/ai/jsonRepair.ts';
import {
  formatLightAiProviderDisplayLabel,
  getLightAiProviderPreference,
} from '../src/canvas/ai/aiProviderMeta.ts';
import {
  AI_PROVIDER_DIRECTORY,
  formatAiProviderDisplayLabel,
  getAiProviderPreference,
  setAiProviderPreference,
} from '../src/canvas/ai/puterAiClient.ts';
import { commitDeliveryResultToEngine } from '../src/canvas/ai/pipeline/commitDelivery.ts';
import { CanvasEngine } from '../src/canvas/core/CanvasEngine.ts';
import { createElement } from '../src/canvas/elements/ElementFactory.ts';

test('jsonRepair strips <think> tags, extracts fenced JSON, and repairs trailing commas & smart quotes', () => {
  assert.equal(stripReasoningThinkTags('<think>internal reasoning</think>  {"ok":true} '), '{"ok":true}');

  const extracted = extractJsonBlock('<think>hmm</think>\n```json\n{"title":"Note","items":[1,2]}\n```');
  assert.deepEqual(extracted, { title: 'Note', items: [1, 2] });

  const repaired = repairAndParseJsonObject('```json\n{“name”: “Studio”, "tags": ["a", ],}\n```');
  assert.deepEqual(repaired, { name: 'Studio', tags: ['a'] });

  assert.equal(repairAndParseJsonObject('[1, 2, 3]'), null);
});

test('aiProviderMeta matches full puterAiClient display labels and preferences across all 13 providers', () => {
  const prev = getAiProviderPreference();
  try {
    for (const entry of AI_PROVIDER_DIRECTORY) {
      setAiProviderPreference(entry.id);
      assert.equal(getLightAiProviderPreference(), getAiProviderPreference());
      assert.equal(
        formatLightAiProviderDisplayLabel(entry.id),
        formatAiProviderDisplayLabel(entry.id),
        `display label parity failed for ${entry.id}`,
      );
    }
  } finally {
    setAiProviderPreference(prev);
  }
});

test('commitDeliveryResultToEngine commits valid delivery once and ignores failed/cancelled deliveries', () => {
  const engine = new CanvasEngine();
  const rect = createElement({ type: 'rectangle', x: 20, y: 20, width: 120, height: 80, text: 'Auth' });

  const rejected = commitDeliveryResultToEngine(engine, {
    success: false,
    cancelled: true,
    error: 'Cancelled',
    runId: 'run_1',
    replyText: 'Cancelled',
    summary: 'Cancelled',
    committedToVisibleCanvas: false,
    registeredSingleUndoStep: false,
    disposedStaging: true,
    concurrentCheck: {
      hasChanges: false,
      hasConflict: false,
      addedByUserIds: [],
      modifiedByUserIds: [],
      deletedByUserIds: [],
      conflictingIds: [],
      summary: 'ok',
    },
    stages: [],
    durationMs: 1,
    modelUsed: 'auto',
  });
  assert.equal(rejected, false);
  assert.equal(engine.getScene().elements.length, 0);

  const committed = commitDeliveryResultToEngine(engine, {
    success: true,
    cancelled: false,
    runId: 'run_2',
    replyText: 'Done',
    summary: 'Added Auth',
    committedToVisibleCanvas: true,
    registeredSingleUndoStep: true,
    disposedStaging: true,
    finalElements: [rect],
    finalSelectedIds: [rect.id],
    concurrentCheck: {
      hasChanges: false,
      hasConflict: false,
      addedByUserIds: [],
      modifiedByUserIds: [],
      deletedByUserIds: [],
      conflictingIds: [],
      summary: 'ok',
    },
    stages: [],
    durationMs: 5,
    modelUsed: 'test-model',
  });
  assert.equal(committed, true);
  assert.equal(engine.getScene().elements.length, 1);
  assert.equal(engine.getScene().elements[0].text, 'Auth');
});

// Real engine regression: preparation is not a commit; a stale scene cannot be overwritten.
test('prepared delivery changes state only after commit and cannot be committed twice', () => {
  const engine = new CanvasEngine();
  const rect = createElement({ type: 'rectangle', x: 10, y: 10, width: 100, height: 80 });
  const delivery = {
    success: true, cancelled: false, deliveryState: 'prepared',
    committedToVisibleCanvas: false, registeredSingleUndoStep: false,
    preparedRevision: engine.getSceneRevision(), finalElements: [rect], modelUsed: 'test',
  };
  assert.equal(engine.getScene().elements.length, 0);
  assert.equal(commitDeliveryResultToEngine(engine, delivery), true);
  assert.equal(delivery.deliveryState, 'committed');
  assert.equal(delivery.committedToVisibleCanvas, true);
  assert.equal(delivery.registeredSingleUndoStep, true);
  const revision = engine.getSceneRevision();
  assert.equal(commitDeliveryResultToEngine(engine, delivery), false);
  assert.equal(engine.getSceneRevision(), revision);
});

test('stale prepared delivery is rejected without changing the visible scene', () => {
  const engine = new CanvasEngine();
  const rect = createElement({ type: 'rectangle', x: 10, y: 10, width: 100, height: 80, text: 'User edit' });
  const delivery = {
    success: true, cancelled: false, deliveryState: 'prepared',
    committedToVisibleCanvas: false, registeredSingleUndoStep: false,
    preparedRevision: engine.getSceneRevision(), finalElements: [], modelUsed: 'test',
  };
  engine.commitAtomicScene({ elements: [rect], source: 'user' });
  assert.equal(commitDeliveryResultToEngine(engine, delivery), false);
  assert.equal(delivery.deliveryState, 'rejected');
  assert.equal(delivery.committedToVisibleCanvas, false);
  assert.equal(delivery.registeredSingleUndoStep, false);
  assert.equal(engine.getScene().elements[0].text, 'User edit');
});
