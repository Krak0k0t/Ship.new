import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CRAZYGAMES_SITELOCK_MESSAGE,
  enforceCrazyGamesSitelock,
  isCrazyGamesHostAllowed,
} from './sitelock';

interface MockElement {
  tagName: string;
  attributes: Record<string, string>;
  style: Record<string, string>;
  textContent: string | null;
  children: MockElement[];
  setAttribute(name: string, value: string): void;
  replaceChildren(...nodes: MockElement[]): void;
}

function createMockElement(tagName: string): MockElement {
  const el: MockElement = {
    tagName,
    attributes: {},
    style: {},
    textContent: null,
    children: [],
    setAttribute(name: string, value: string) {
      this.attributes[name] = value;
    },
    replaceChildren(...nodes: MockElement[]) {
      this.children = nodes;
    },
  };
  return el;
}

function createMockDocument() {
  const existingChild = createMockElement('div');
  const body = createMockElement('body');
  body.replaceChildren(existingChild);

  return {
    body,
    createElement(tagName: string) {
      return createMockElement(tagName);
    },
  } as unknown as Document & { body: MockElement };
}

test('allows crazygames.com, subdomains, localhost, and 127.0.0.1', () => {
  assert.equal(isCrazyGamesHostAllowed('crazygames.com'), true);
  assert.equal(isCrazyGamesHostAllowed('CrazyGames.COM'), true);
  assert.equal(isCrazyGamesHostAllowed('www.crazygames.com'), true);
  assert.equal(isCrazyGamesHostAllowed('files.crazygames.com'), true);
  assert.equal(isCrazyGamesHostAllowed('game-123.preview.crazygames.com'), true);
  assert.equal(isCrazyGamesHostAllowed('localhost'), true);
  assert.equal(isCrazyGamesHostAllowed('127.0.0.1'), true);
});

test('rejects spoofed, empty, or third-party hostnames', () => {
  assert.equal(isCrazyGamesHostAllowed(''), false);
  assert.equal(isCrazyGamesHostAllowed('.crazygames.com'), false);
  assert.equal(isCrazyGamesHostAllowed('notcrazygames.com'), false);
  assert.equal(isCrazyGamesHostAllowed('evil-crazygames.com'), false);
  assert.equal(isCrazyGamesHostAllowed('crazygames.com.evil.org'), false);
  assert.equal(isCrazyGamesHostAllowed('itch.io'), false);
  assert.equal(isCrazyGamesHostAllowed('example.com'), false);
});

test('enforceCrazyGamesSitelock allows valid hosts without clearing body or throwing', () => {
  const doc = createMockDocument();
  const initialChildren = [...doc.body.children];

  assert.doesNotThrow(() => {
    enforceCrazyGamesSitelock('files.crazygames.com', doc);
  });
  assert.deepEqual(doc.body.children, initialChildren);
});

test('enforceCrazyGamesSitelock clears body, shows message, and throws on disallowed host', () => {
  const doc = createMockDocument();

  assert.throws(
    () => {
      enforceCrazyGamesSitelock('unauthorized-mirror.example', doc);
    },
    (err: unknown) => err instanceof Error && err.message === CRAZYGAMES_SITELOCK_MESSAGE,
  );

  assert.equal(doc.body.children.length, 1);
  assert.equal(doc.body.children[0].textContent, CRAZYGAMES_SITELOCK_MESSAGE);
  assert.equal(doc.body.children[0].attributes.role, 'alert');
});
