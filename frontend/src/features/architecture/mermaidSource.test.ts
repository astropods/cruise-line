import { describe, expect, test } from 'bun:test';
import { normalizeMermaidSource } from './mermaidSource';

describe('normalizeMermaidSource', () => {
  test('strips a mermaid fence', () => {
    expect(normalizeMermaidSource('```mermaid\nflowchart TD\n  A --> B\n```')).toBe('flowchart TD\n  A --> B');
  });

  test('strips a bare fence', () => {
    expect(normalizeMermaidSource('```\nsequenceDiagram\n```')).toBe('sequenceDiagram');
  });

  test('leaves unfenced source alone apart from trimming', () => {
    expect(normalizeMermaidSource('  flowchart LR\n  A --> B  ')).toBe('flowchart LR\n  A --> B');
  });

  test('quotes edge labels that contain brackets', () => {
    const source = [
      'flowchart LR',
      '  Agent[Agent / LLM] -->|links[]| Tool[slackMessageAuthorTool]',
      '  Tool -->|mapLimited x4| Parse[parsePermalink]',
      '  MA -->|conversations.replies| Slack[(Slack API)]',
    ].join('\n');
    expect(normalizeMermaidSource(source)).toBe(
      [
        'flowchart LR',
        '  Agent[Agent / LLM] -->|"links[]"| Tool[slackMessageAuthorTool]',
        '  Tool -->|mapLimited x4| Parse[parsePermalink]',
        '  MA -->|conversations.replies| Slack[(Slack API)]',
      ].join('\n'),
    );
  });

  test('quotes labels on other arrow styles and escapes inner quotes', () => {
    expect(normalizeMermaidSource('graph TD\n  A -.->|parse(url)| B\n  B ==>|say "hi"| C')).toBe(
      'graph TD\n  A -.->|"parse(url)"| B\n  B ==>|"say #quot;hi#quot;"| C',
    );
  });

  test('leaves already-quoted edge labels alone', () => {
    const source = 'flowchart LR\n  A -->|"links[]"| B';
    expect(normalizeMermaidSource(source)).toBe(source);
  });

  test('does not touch non-flowchart diagrams', () => {
    const source = 'sequenceDiagram\n  A->>B: items[] | more';
    expect(normalizeMermaidSource(source)).toBe(source);
  });
});
